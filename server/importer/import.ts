import * as path from 'path'
import * as fs from 'fs'
import * as csv from 'csv-parser'
import { Client as ElasticClient } from '@elastic/elasticsearch'
import * as moment from 'moment'
import { ICSVExpenseRow, Expense, IElasticExpenseDocument } from './../src/declarations'

const main = async () => {
	console.log('\nimporter script\n')

	// get path of file to import
	const importDir = path.resolve(path.dirname(__filename), 'data')
	// find CSVs in specified data dir
	const filesPaths: string[] = fs.readdirSync(importDir).filter(sPath => sPath.endsWith('.csv'))

	if (filesPaths.length < 1) {
		console.log('no data files to import')
		return
	}
	console.log(`found ${filesPaths.length} csv files`)
	const filePathDatesAsNumbers: number[] = filesPaths.map(
		sPath => Number(
			sPath
				.replace('.csv', '')
				.replace('ix_', '')
		)
	)
	const sortedDates = filePathDatesAsNumbers.sort((a, b) => b - a) // Sort descending
	
	let results: IElasticExpenseDocument[] = []
	let importFilePath: string | null = null
	
	// Try files from newest to oldest until one works
	for (const date of sortedDates) {
		const importFileName = `ix_${date}.csv`
		importFilePath = path.resolve(importDir, importFileName)
		console.log(`trying to import from ${importFileName}`)
		
		try {
			results = await readInFile(importFilePath)
			console.log(`successfully imported from ${importFileName}`)
			break
		} catch (err) {
			console.log(`failed to read ${importFileName}, trying next file...`)
			if (date === sortedDates[sortedDates.length - 1]) {
				// Last file failed, exit with error
				console.error('All files failed to read:', err)
				process.exit(1)
			}
		}
	}

	console.log(`${results.length} expenses read from csv`)

	if (results.length < 1) {
		throw new Error('no past expenses parsed from csv - aborting (leaving existing index untouched)')
	}

	const client = new ElasticClient({ node: 'http://elasticsearch:9200' })
	const indexName = String(process.env.ELASTIC_INDEX)
	const elasticDocumentType = String(process.env.ELASTIC_TYPE)

	//
	// put mapping
	//
	const elasticIndexMapping = {
		mappings: {
			properties: {
				Category: { "type": "keyword" },
				Date: { "type": "date", "format": "MM/dd/yyyy" },
				Fullcategory: { "type": "keyword" },
				Subcategory: { "type": "keyword" }
			}
		}
	}

	try {
		await client.indices.delete({ index: indexName })
	} catch (err) {
		console.log('\nerror deleting index:\n', err.message, '\n\n', err, '\n\n')
	}
	try {
		await client.indices.create({
			index: indexName,
			body: elasticIndexMapping
		})
	} catch (err) {
		console.log('\nerror applying mapping:\n', err.message, '\n\n', err, '\n\n')
	}

	// try {
	// 	const oFetchedMapping = await client.indices.getMapping()
	// 	// @ts-ignore
	// 	let expenseObjectMapping = oFetchedMapping.body['expense-explorer-index'].mappings
	// 	// console.log(expenseObjectMapping)
	// 	// console.log('\n\initialDate: ', expenseObjectMapping.expense.properties.Date.type, '\n\n')
	// } catch (err) {
	// 	console.log('error getting mapping')
	// }

	// 
	// store expenses
	//
	// elastic bulk bodies are interleaved action/document rows
	const elasticBulkInsertDocumentBody: Array<{ index: { _index: string, _id?: string } } | IElasticExpenseDocument> = []

	results.forEach((expenseObject) => {
		elasticBulkInsertDocumentBody.push({ index: { _index: indexName, _id: expenseObject.ID } })
		elasticBulkInsertDocumentBody.push({
			...expenseObject
		})
	})

	const { body: bulkResponse } = await client.bulk({
		index: indexName,
		body: elasticBulkInsertDocumentBody
	})

	// the 5.x client types response bodies loosely, so narrow what we consume
	const bulkItems: Array<{ index?: { error?: unknown } }> = bulkResponse.items ?? []
	if (bulkResponse.errors) {
		const errors = bulkItems
			.map(item => item.index?.error)
			.filter((error): error is NonNullable<typeof error> => Boolean(error))
		throw new Error(`bulk insert reported errors for ${errors.length} documents, e.g. ${JSON.stringify(errors[0])}`)
	}

	console.log(`imported ${results.length} expenses into ${indexName}`)
}

main().catch((err) => {
	console.error('\nimport failed:\n', err)
	process.exit(1)
})

async function readInFile(importFilePath: string) {
	return new Promise<IElasticExpenseDocument[]>((resolve, reject) => {

		const results: IElasticExpenseDocument[] = []

		// a UTF-8 BOM breaks the first csv header: it arrives as literally
		// '"Date"' (BOM + quotes) instead of Date, silently dropping every row
		fs.createReadStream(importFilePath)
			.on('error', (err) => {
				console.error('Error reading file:', err)
				reject(err)
			})
			.pipe(csv({
				mapHeaders: ({ header }) => header.replace(/^\uFEFF/, '').replace(/^"|"$/g, ''),
			}))
			.on('data', (data: ICSVExpenseRow) => {
				// only store past expenses (exports can contain future-dated entries)
				// csv date formats: old exports MM/DD/YYYY, newer exports YYYY-MM-DD
				const expenseDate: moment.Moment = moment(data.Date, ['MM/DD/YYYY', 'MM/DD/Y', 'YYYY-MM-DD'])
				if (expenseDate.isValid() && expenseDate.isBefore(moment())) {
					// amounts: the last separator is always the decimal one
					// ("110,4" | "1.234,56" old danish, "-39.30" | "1,234.56" newer)
					const rawAmount = data.Amount.trim()
					const decimalSeparatorPosition = Math.max(rawAmount.lastIndexOf(','), rawAmount.lastIndexOf('.'))
					let amount = parseFloat(
						rawAmount.replace(/[.,]/g, (separator, position) => (position === decimalSeparatorPosition ? '.' : ''))
					)
					amount *= process.env?.EUR_TO_USD ? Number(process.env.EUR_TO_USD) : 1 // convert to dollars or keep as is (euros?)
					amount *= -1 // make positive
					// save ID before deleting
					const expenseId = data.ID
					// remove certain properties
					delete data.Payment
					delete data.Currency
					delete data.Note
					delete data.ID

					return results.push({
						...data,
						ID: expenseId,
						// normalise to the MM/DD/YYYY format all consumers expect
						// (newer exports are YYYY-MM-DD)
						Date: expenseDate.format('MM/DD/YYYY'),
						Amount: amount,
						Fullcategory: data.Category + '_' + data.Subcategory
					})
				}
			})
			.on('end', () => {
				resolve(results)
			})
			.on('error', (err) => {
				console.error('Error parsing CSV:', err)
				reject(err)
			})
	})
}
