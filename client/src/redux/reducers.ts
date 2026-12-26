import * as moment from 'moment'
import { Action, ActionType } from './actions'
import { Store } from './store'

const initialState: Store.App = {
	initialDate: moment(),
	endDate: moment().add(1, 'days'),
	summary: null,
	summaryFailed: false,
	filter: null,
	scope: 'month',
	yearlyBudget: undefined,
}

export function appReducers(
	state: Store.App = initialState,
	action: Action,
): Store.App {
	switch (action.type) {
		case ActionType.SET_DATE:
			return {
				...state,
				initialDate: action.initialDate,
				endDate: action.endDate,
				summary: null,
			}
		case ActionType.SET_BUDGET:
			return {
				...state,
				yearlyBudget: action.yearlyBudget,
			}
		case ActionType.SET_FILTER:
			return {
				...state,
				filter: action.filter,
			}
		case ActionType.CHANGE_MONTH:
			const { backwards } = action
			const { initialDate, scope } = state

			let date = initialDate.clone()
			// custom ranges are edited via the date inputs, not navigated
			const offsetUnit = scope === 'year' ? 'years' : 'months'

			date = backwards
				? date.subtract(1, offsetUnit)
				: date.add(1, offsetUnit)

			return {
				...state,
				initialDate: date,
				summary: null,
			}
		case ActionType.CHANGE_SCOPE:
			return {
				...state,
				scope: action.scope,
				summary: action.summary,
			}
		case ActionType.GET_SUMMARY:
			// a new request clears any previous failure
			return {
				...state,
				summaryFailed: false,
			}
		case ActionType.GET_SUMMARY_SUCCEEDED:
			return {
				...state,
				summary: action.summary,
				summaryFailed: false,
			}
		case ActionType.GET_SUMMARY_FAILED:
			return {
				...state,
				summary: null,
				summaryFailed: true,
			}
	}

	return state
}
