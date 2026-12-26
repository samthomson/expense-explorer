
import { Client as ElasticClient } from '@elastic/elasticsearch'
import * as moment from 'moment'

export const search = async () => {

	const client = new ElasticClient({ node: 'http://elasticsearch:9200' })
	const index: string = String(process.env.ELASTIC_INDEX)

	const scope: string = 'month'
	const queriedDate = moment()
	const scopePeriod: any = (scope === 'month') ? 'month' : 'year'
	const lowerDateRange = queriedDate.startOf(scopePeriod).format('DD/MM/Y')
	const upperDateRange = queriedDate.endOf(scopePeriod).format('DD/MM/Y')

	const query = {
		index: process.env.ELASTIC_INDEX,
		body: {
			query: {
				range: {
					Date: {
						gte: lowerDateRange,
						lte: upperDateRange,
						format: "dd/MM/yyyy"
					}
				}
			},
			size: 10000,
			aggs: {
				time_spending_breakdown: {
					date_histogram: {
						field: "Date",
						interval: "day"
					},
					aggs: {
						unit_total: { "sum": { "field": "Amount" } }
					}
				},
				category_spending_breakdown: {
					terms: { "field": "Category" },
					aggs: {
						unit_total: { "sum": { "field": "Amount" } }
					}
				}
			}
		}
	}

	const util = require('util')
	const result = await client.search(query).catch((err: any) => console.log(util.inspect(err, { showHidden: false, depth: null })))




	console.log(util.inspect(result, { showHidden: false, depth: null }))

	// console.log(result)
	// if (result && result.body && result.body.hits && result.body.hits.hits) {

	// }
}

search()
