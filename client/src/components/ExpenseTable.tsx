import { Expense } from '@shared/declarations'
import * as moment from 'moment'
import * as React from 'react'
import NumberDisplay from 'src/components/NumberDisplay'

interface IProps {
	onSetFilter: (term: string, match: string) => void
	expenses: Expense[]
}

export class ExpenseTable extends React.Component<IProps, {}> {
	constructor(props: IProps) {
		super(props)
	}

	public render() {
		const { expenses } = this.props

		return (
			<div>
				{expenses.length > 0 && (
					<table className="ui celled table">
						<thead>
							<tr>
								<th>#</th>
								<th>usd</th>
								<th>item</th>
								<th>category</th>
								<th>subcategory</th>
								<th>date</th>
							</tr>
						</thead>
						<tbody>
							{expenses.map((expense, i) => {
								const {
									category,
									subcategory,
									vendor,
								} = expense
								return (
									<tr key={i}>
										<td>{i + 1}</td>
										<td>
											$
											<NumberDisplay
												value={Number(
													expense.amount.toFixed(
														2,
													),
												)}
											/>{' '}
										</td>
										<td>
											<a
												onClick={() =>
													this.props.onSetFilter(
														'Vendor',
														vendor,
													)
												}
											>
												{vendor}
											</a>
										</td>
										<td>
											<a
												onClick={() =>
													this.props.onSetFilter(
														'Category',
														category,
													)
												}
											>
												{category}
											</a>
										</td>
										<td>
											<a
												onClick={() =>
													this.props.onSetFilter(
														'Subcategory',
														subcategory,
													)
												}
											>
												{subcategory}
											</a>
										</td>
										<td>
											{this.renderDate(
												expense.date,
											)}
										</td>
									</tr>
								)
							})}
						</tbody>
					</table>
				)}
				{expenses.length === 0 && <div>... no expense data</div>}
			</div>
		)
	}

	private renderDate(date: string) {
		// format that went into elastic (raw)
		return moment(date, 'MM/DD/YYYY').format('ddd Do MMM')
	}
}

export default ExpenseTable
