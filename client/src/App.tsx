import { Filter, Summary } from '@shared/declarations'
import * as SharedTypes from '@shared/declarations'
import * as moment from 'moment'
import * as React from 'react'
// @ts-ignore
import { Line as LineChart, Pie as PieChart } from 'react-chartjs'
import { connect } from 'react-redux'
import 'src/App.css'
import CategoryExpenses from 'src/components/CategoryExpenses'
import DateEntry from 'src/components/DateEntry'
import ExpenseTable from 'src/components/ExpenseTable'
import ScopedTitle from 'src/components/ScopedTitle'
import ScopeInput from 'src/components/ScopeInput'
import ScopeNavigation from 'src/components/ScopeNavigation'
import SpendingOverTime from 'src/components/SpendingOverTime'
import SpendingSummary from 'src/components/SpendingSummary'

import {
	Action,
	changeMonth as changeMonthAction,
	changeScope as changeScopeAction,
	getSummary as getSummaryAction,
	setBudget as setBudgetAction,
	setFilter as setFilterAction,
} from 'src/redux/actions'
import { Store } from 'src/redux/store'
import './../node_modules/semantic-ui-css/semantic.min.css'

interface IAppProps {
	yearlyBudget?: number
	initialDate: moment.Moment
	endDate: moment.Moment 
	filter: Filter | null
	summary: Summary | null
	summaryFailed: boolean
	scope: SharedTypes.Scope
	changeMonth: (backwards: boolean) => void
	changeScope: (scope: string) => void
	getSummary: () => void
	setBudget: (yearlyBudget: number) => void
	setFilter: (filter: Filter | null) => void
}

const App: React.StatelessComponent<IAppProps> = ({initialDate, endDate, filter, summary, summaryFailed, scope, yearlyBudget, changeMonth, changeScope, getSummary, setBudget, setFilter}) => {
	
	
	


	const handleChangeMonth = (backwards: boolean) => {
		changeMonth(backwards)
		getSummary()
	}

	const handleChangeScope = (newScope: SharedTypes.Scope) => {
		changeScope(newScope)
		getSummary()
	}

	const handleChangeBudget = (budget: number) => {
		setBudget(budget)
		getSummary()
	}

	const handleSetFilter = (term: string, match: string) => {
		setFilter({ term, match })
		getSummary()
	}

	const handleRemoveFilter = () => {
		setFilter(null)
		getSummary()
	}

	

	// always shown, so the scope/date controls stay usable while loading or after a failed request
	const header = (
		<div className="ui grid">
			<div className="three column row">
				<div className="column">
					<ScopeInput scope={scope} changeScope={(newScope: SharedTypes.Scope) => handleChangeScope(newScope)} />
					{scope === 'custom' && <DateEntry />}
				</div>
				<div className="column centered-text">
					<ScopedTitle initialDate={initialDate} endDate={endDate} scope={scope} filter={filter} removeFilter={() => handleRemoveFilter()} />
				</div>
				<div className="column">
					{scope !== 'custom' && <ScopeNavigation navigate={handleChangeMonth} />}
				</div>
			</div>
		</div>
	)

	if (!summary) {
		const statusMessage = summaryFailed
			? 'failed to load expenses - is the server running? (docker compose logs server)'
			: 'loading...'
		return (
			<div className="App ui container">
				<h1>expense explorer</h1>
				{header}
				<br />
				<h2 className="centered-text">{statusMessage}</h2>
			</div>
		)
	}

	const {
		spendingByCategory,
		spendingBySubcategory,
		spendingOverTime,
		expenses,
		totalExpenditure,
	}: Summary = summary

	return (
		<div className="App ui container">
			<h1>expense explorer</h1>
			{header}

			{/* render expenses for current date */}
			{!!totalExpenditure && totalExpenditure > 0 && spendingOverTime && spendingByCategory && spendingBySubcategory && expenses && summary.averagePerUnit && (
				<div>
					<br />
					<SpendingSummary summary={summary} yearlyBudget={yearlyBudget} scope={scope} initialDate={initialDate} setBudget={handleChangeBudget} />
					<SpendingOverTime initialDate={initialDate} scope={scope} summary={summary} timeunits={spendingOverTime} />
					<br />
					<CategoryExpenses
						categories={spendingByCategory}
						onSetFilter={handleSetFilter}
						categoryName={'Category'}
					/>
					<br />
					<CategoryExpenses
						categories={spendingBySubcategory}
						onSetFilter={handleSetFilter}
						categoryName={'Subcategory'}
					/>
					<br />
					<div>
						<h3>Expenses</h3>
						<ExpenseTable
							onSetFilter={handleSetFilter}
							expenses={expenses}
						/>
					</div>
				</div>
			)}
			{totalExpenditure === 0 && (
				<div>
					<br />
					<h2 className="centered-text">
						no expense data for current period..
					</h2>
				</div>
			)}
		</div>
	)

}

const mapStateToProps = (state: Store.App) => {
	const { initialDate, endDate, filter, summary, summaryFailed, scope, yearlyBudget } = state
	return {
		initialDate,
		filter,
		summary,
		summaryFailed,
		scope,
		yearlyBudget,
		endDate
	}
}

const mapDispatchToProps = (dispatch: React.Dispatch<Action>) => ({
	changeMonth: (backwards: boolean) => dispatch(changeMonthAction(backwards)),
	changeScope: (scope: SharedTypes.Scope) => dispatch(changeScopeAction(scope)),
	getSummary: () => dispatch(getSummaryAction()),
	setBudget: (yearlyBudget: number) => dispatch(setBudgetAction(yearlyBudget)),
	setFilter: (filter: Filter) => dispatch(setFilterAction(filter)),
})

export default connect(
	mapStateToProps,
	mapDispatchToProps,
)(App)
