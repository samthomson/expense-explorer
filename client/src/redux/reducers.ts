import * as moment from 'moment'
import { Action, ActionType } from './actions'
import { Store } from './store'

const initialState: Store.App = {
	initialDate: moment(),
	endDate: moment().add(1, 'days'),
	oSummary: null,
	bSummaryFailed: false,
	filter: null,
	sScope: 'month',
	nYearlyBudget: undefined,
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
				oSummary: null,
			}
		case ActionType.SET_BUDGET:
			return {
				...state,
				nYearlyBudget: action.nYearlyBudget,
			}
		case ActionType.SET_FILTER:
			return {
				...state,
				filter: action.filter,
			}
		case ActionType.CHANGE_MONTH:
			const { bBackwards } = action
			const { initialDate, sScope } = state

			let oDate = initialDate.clone()
			// custom ranges are edited via the date inputs, not navigated
			const sOffsetUnit = sScope === 'year' ? 'years' : 'months'

			oDate = bBackwards
				? oDate.subtract(1, sOffsetUnit)
				: oDate.add(1, sOffsetUnit)

			return {
				...state,
				initialDate: oDate,
				oSummary: null,
			}
		case ActionType.CHANGE_SCOPE:
			return {
				...state,
				sScope: action.sScope,
				oSummary: action.oSummary,
			}
		case ActionType.GET_SUMMARY:
			// a new request clears any previous failure
			return {
				...state,
				bSummaryFailed: false,
			}
		case ActionType.GET_SUMMARY_SUCCEEDED:
			return {
				...state,
				oSummary: action.oSummary,
				bSummaryFailed: false,
			}
		case ActionType.GET_SUMMARY_FAILED:
			return {
				...state,
				oSummary: null,
				bSummaryFailed: true,
			}
	}

	return state
}
