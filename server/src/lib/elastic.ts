import * as SharedTypes from '@shared/declarations'
import { Summary, Filter, ElasticSummaryResponse, Expense, PossibleTimeUnits } from '@shared/declarations'
import * as ServerTypes from '../declarations'
import { IElasticExpenseDocument } from '../declarations'
import * as moment from 'moment'
import * as HelperUtil from './helper'
import { Client } from '@elastic/elasticsearch'
const client = new Client({ node: 'http://elasticsearch:9200' })

export const getDocument = async (
	id: string | number,
): Promise<IElasticExpenseDocument | null> => {
	const result = await client.get(() => ({
		index: process.env.ELASTIC_INDEX,
		type: process.env.ELASTIC_TYPE,
		id,
	}))
	if (result?.body?._source) {
		const expense = result.body._source
		return {
			...expense,
			vendor: expense.Vendor,
			category: expense.Category,
			subcategory: expense.Subcategory,
			amount: expense.Amount,
			date: expense.Date,
		}
	} else {
		return null
	}
}

const buildElasticQuery = ({ lowerDateRange, upperDateRange, filter, scope }: ServerTypes.BuildElasticQueryInput) => {

	const maxResults = 10000
	// year gets month aggs, month/custom gets days
	const aggregationInterval = scope === 'year' ? 'month' : 'day'

	const mustQueries: unknown[] = []

	mustQueries.push({
		range: {
			Date: {
				gte: lowerDateRange,
				lte: upperDateRange,
				format: 'dd/MM/yyyy',
			},
		},
	})

	// option free text matching
	if (filter) {
		mustQueries.push({
			match: { [filter.term]: filter.match },
		})
	}

	const query = {
		index: process.env.ELASTIC_INDEX,
		body: {
			query: {
				bool: {
					must: mustQueries,
				},
			},
			size: maxResults,
			aggs: {
				time_spending_breakdown: {
					date_histogram: {
						field: 'Date',
						calendar_interval: aggregationInterval,
					},
					aggs: {
						unit_total: { sum: { field: 'Amount' } },
					},
				},
				category_spending_breakdown: {
					terms: { field: 'Category', size: maxResults },
					aggs: {
						unit_total: { sum: { field: 'Amount' } },
					},
				},
				subcategory_spending_breakdown: {
					terms: { field: 'Fullcategory', size: maxResults },
					aggs: {
						unit_total: { sum: { field: 'Amount' } },
					},
				},
			},
			sort: [
				{
					Date: {
						order: 'asc',
					},
				},
			],
		},
	}

	return query
}

export const getExpenseDataFromResults = (queryResult: ElasticSummaryResponse): ServerTypes.ExpenseData => {
	const { hits } = queryResult.body.hits
	const expensesToReturn: Expense[] = []

	for (let index = 0; index < hits.length; index++) {
		expensesToReturn.push(elasticDocumentToObject(hits[index]._source))
	}

	const totalExpenditure = expensesToReturn.reduce(
		(runningTotal: number, { amount }) =>
			runningTotal + amount,
		0,
	)

	return {
		totalExpenditure: Number(totalExpenditure.toFixed(2)),
		numberOfExpenses: expensesToReturn.length,
		expenses: expensesToReturn,
	}

}

const categorySpending = (categoryAggregation: SharedTypes.CategorySpendingBreakdown, subCategoryAggregation: SharedTypes.CategorySpendingBreakdown): { categorySpending: SharedTypes.Category[], subcategorySpending: SharedTypes.Category[] } => {
	const totalExpenditure: number = categoryAggregation.buckets.reduce(
		(total: number, bucket) =>
			total + bucket.unit_total.value,
		0,
	)

	//
	// spending by category
	//

	const categorySpending = categoryAggregation.buckets.map(
		({ key, doc_count, unit_total }) => {
			return {
				category: key,
				expenseCount: doc_count,
				total: unit_total.value,
				percent:
					(unit_total.value /
						totalExpenditure) *
					100,
			}
		},
	)

	//
	// spending by subcategory
	//
	const subcategorySpending = subCategoryAggregation.buckets.map(
		(bucket) => {
			return {
				category: bucket.key,
				expenseCount: bucket.doc_count,
				total: bucket.unit_total.value,
				percent:
					(bucket.unit_total.value /
						totalExpenditure) *
					100,
			}
		},
	)
	return {
		categorySpending,
		subcategorySpending
	}
}

const numberOfUnits = (spendingOverTimeBucket: SharedTypes.TimeSpendingBreakdown, scope: SharedTypes.Scope): number => {
	let numberOfUnits: number =
		spendingOverTimeBucket.buckets.length

	if (scope === 'year') {
		const dayOfYear: number = moment().dayOfYear()
		const monthsThroughYear: number =
			(dayOfYear / 365) * 12
		numberOfUnits = monthsThroughYear
	}

	return numberOfUnits
}


/**
 * Take all expenses and group by date/month (if not done so already), then maybe derive stats per grouping.
 *
 */
const spendingOverTime = ({ scope, queriedDate, endDate, spendingOverTimeBucket, totalExpenditure, budget }: ServerTypes.SpendingOverTimeInput): ServerTypes.SpendingOverTimeData => {
	// build up empty state objects
	const possibleTimeUnits: PossibleTimeUnits = {}
	// dates of the month
	if (scope === 'month') {
		// get all dates for the month
		const numberOfDays: number = queriedDate.daysInMonth() // get number of days in current month
		for (
			let index = 0;
			index < numberOfDays;
			index++
		) {
			possibleTimeUnits[index + 1] = {}
		}
	}
	// months of the year
	if (scope === 'year') {
		for (let index = 0; index < 12; index++) {
			possibleTimeUnits[index + 1] = {}
		}
	}
	// custom
	if (scope === 'custom' && endDate) {
		// get all dates for the period
		const numberOfDays: number = endDate.diff(queriedDate, 'days') + 1
		for (
			let index = 0;
			index < numberOfDays;
			index++
		) {
			const indexDate = queriedDate.clone().add(index, 'days')
			// create key matching date format in elastic docs
			possibleTimeUnits[indexDate.format('MM/DD/Y')] = {}
		}
	}



	// current year and year mode
	let prospectiveBudgetForForecast = undefined
	if (
		scope === 'year' &&
		moment(queriedDate).isSame(new Date(), scope)
	) {
		// get exact monthly average
		const dayOfYear: number = moment().dayOfYear()
		const monthsThroughYear: number =
			(dayOfYear / 365) * 12

		if (totalExpenditure && budget) {
			prospectiveBudgetForForecast =
				(budget - totalExpenditure) /
				(12 - monthsThroughYear)
		}
	}
	if (
		scope === 'month' &&
		moment(queriedDate).isSame(new Date(), scope)
	) {
		// get exact monthly average
		const dayOfMonth: number = moment().date()
		const daysInMonth: number = moment().daysInMonth()

		const daysThroughMonth: number =
			(dayOfMonth / daysInMonth) * daysInMonth

		if (totalExpenditure && budget) {
			const budgetRemaining = budget - totalExpenditure
			const daysRemaining = daysInMonth - daysThroughMonth
			prospectiveBudgetForForecast = budgetRemaining / daysRemaining
		}
	}
	// todo: what about custom?

	// for each possible time unit, see if we have matching data - or return zeros (missing dates)
	// go through each possible date we could have data for
	const timeUnitSpending = Object.keys(possibleTimeUnits).map(
		(key: string) => {
			// find matching data stores for that date
			const matchingPeriods = spendingOverTimeBucket.buckets.filter(
				(bucket) => {
					const periodDate = moment(
						bucket.key_as_string,
						'MM/DD/Y',
					)

					if (scope === 'month') {
						return periodDate.date() === Number(key)
					} 
					if (scope === 'year') {
						return periodDate.month() + 1 === Number(key)
					}
					if (scope === 'custom') {
						// same as month?
						return bucket.key_as_string === key
					}
				},
			)

			return {
				date: key,
				expenseCount: matchingPeriods?.[0]?.doc_count ?? 0,
				total:
					matchingPeriods.length > 0
						? Number(matchingPeriods[0].unit_total.value.toFixed(
							0,
						))
						: 0,
			}
		},
	)

	spendingOverTimeBucket.buckets.map((bucket) => {
		return {
			date: bucket.key_as_string,
			expenseCount: bucket.doc_count,
			total: bucket.unit_total.value.toFixed(0),
		}
	})

	return { spendingOverTime: timeUnitSpending, prospectiveBudgetForForecast }
}

const spendingProjection = ({ queriedDate, average, scope, spendingOverTimeData }: ServerTypes.ProjectionDataInput) => {

	const projectedSpendingOverTime = null
	const projectionForScope = null

	// if month/ye ar mode, check if current date is in the same period 

	// otherwise check it is within the two dates. or don't have this feature for custom?
	const isSamePeriod = scope !== 'custom' && moment(queriedDate).isSame(new Date(), scope)

	// todo: what about custom?
	if (isSamePeriod) {
		// current scope
		// projected 'scope expenditure'
		const totalUnits: number =
			scope === 'year' ? 12 : queriedDate.daysInMonth()
		// result['projectionForScope'] = average * totalUnits

		// projected dated spending
		const projectedUnits = spendingOverTimeData.map(unit => {
			return {
				...unit,
				total: average || 0,
			}
		})

		// projection data is from now until end of period, until now should be real data
		const currentUnit =
			scope === 'year' ? moment().month() + 1 : moment().date()
		// year mode - before current month, so in april, take month jan feb mar
		// april = 3, so we add one
		// month mode - before current date, so on 4th, take 1st 2nd 3rd
		// 18th = 18
		const medianData = []
		for (
			let index = 0;
			index < currentUnit - 1;
			index++
		) {
			medianData.push(spendingOverTimeData[index].total)
			projectedUnits[index].total =
				spendingOverTimeData[index].total
		}
		// override median data
		const maybeMode = HelperUtil.mode(medianData)

		return {
			medianPerUnit: HelperUtil.median(medianData),
			modePerUnit: maybeMode?.[0] ?? 0,
			projectionForScope: average * totalUnits,
			projectedSpendingOverTime: projectedUnits
		}
	}

	return {
		projectionForScope,
		projectedSpendingOverTime
	}
}

export const getSummary = async ({
	date,
	scope,
	filter,
	budget,
	endDate
}: SharedTypes.GetSummaryInput): Promise<Summary> => {
	// build date range query
	const queriedDate = moment(date)
	const queriedEndDate = moment(endDate)
	// year mode gets year scope, month/custom get month (date) scope
	const scopePeriod = scope !== 'month' ? 'year' : 'month'

	let lowerDateRange = queriedDate.clone().startOf(scopePeriod).format('DD/MM/Y')
	let upperDateRange = queriedDate.clone().endOf(scopePeriod).format('DD/MM/Y')

	if (scope === 'custom') {
		lowerDateRange = moment(date).format('DD/MM/Y')
		upperDateRange = queriedEndDate.format('DD/MM/Y')
	}

	const query = buildElasticQuery({ filter, lowerDateRange, upperDateRange, scope })

	let result: ElasticSummaryResponse | null = null
	
	try {
		result = await client.search(query)
	} catch (err) {
		// If index doesn't exist yet, return empty data instead of throwing
		if (err?.meta?.body?.error?.type === 'index_not_found_exception') {
			console.log('Index not found yet, returning empty data')
			return {
				expenses: [],
				spendingOverTime: [],
				spendingByCategory: [],
				spendingBySubcategory: [],
				projectedSpendingOverTime: null,
				projectionForScope: null,
				prospectiveBudgetForForecast: 0,
				totalExpenditure: 0,
				numberOfExpenses: 0,
				averagePerUnit: 0,
				medianPerUnit: 0,
				modePerUnit: 0,
			}
		}
		// For other errors, log and re-throw
		console.log(JSON.stringify(err, null, 4))
		throw err
	}

	if (
		!(
			result?.body?.hits?.hits &&
			result?.body?.aggregations?.category_spending_breakdown &&
			result?.body?.aggregations?.subcategory_spending_breakdown &&
			result?.body?.aggregations?.time_spending_breakdown
		)
	) {
		throw Error('missing required result data from elastic query')
	}

	const expenseData = getExpenseDataFromResults(result)
	const { totalExpenditure } = expenseData


	const aggDump = result.body.aggregations


	const categorySpendingData = categorySpending(aggDump.category_spending_breakdown, aggDump.subcategory_spending_breakdown)

	const spendingOverTimeData = spendingOverTime({ scope, queriedDate, endDate: queriedEndDate, spendingOverTimeBucket: aggDump.time_spending_breakdown, totalExpenditure, budget })
	const unitCount = numberOfUnits(aggDump.time_spending_breakdown, scope)
	const average = (totalExpenditure / unitCount)

	const totalsPerPeriod = spendingOverTimeData.spendingOverTime.map(item => Number(item.total))

	const medianPerUnit = HelperUtil.median(totalsPerPeriod)
	const maybeMode = HelperUtil.mode(totalsPerPeriod)

	const spendingProjectionData = spendingProjection({ spendingOverTimeData: spendingOverTimeData.spendingOverTime, scope, queriedDate, average })


	const returnSummary: Summary = {
		// historic data
		expenses: expenseData.expenses,
		spendingOverTime: spendingOverTimeData.spendingOverTime,
		spendingByCategory: categorySpendingData.categorySpending,
		spendingBySubcategory: categorySpendingData.subcategorySpending,
		// projected data
		projectedSpendingOverTime: spendingProjectionData.projectedSpendingOverTime,
		projectionForScope: spendingProjectionData.projectionForScope,
		// budget
		prospectiveBudgetForForecast: spendingOverTimeData.prospectiveBudgetForForecast,
		// stats
		totalExpenditure,
		numberOfExpenses: expenseData.numberOfExpenses,
		averagePerUnit: Number(average.toFixed(2)),
		medianPerUnit: spendingProjectionData?.medianPerUnit ?? medianPerUnit,
		modePerUnit: spendingProjectionData?.modePerUnit ?? (maybeMode?.[0] ?? 0),
	}

	return returnSummary
}

const elasticDocumentToObject = (doc: IElasticExpenseDocument): Expense => {
	return {
		...doc,
		vendor: doc.Vendor,
		category: doc.Category,
		subcategory: doc.Subcategory,
		amount: Number(doc.Amount.toFixed(2)),
		date: doc.Date,
	}
}
