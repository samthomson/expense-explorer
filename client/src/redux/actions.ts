import * as SharedTypes from '@shared/declarations'
import moment from 'moment'

export enum ActionType {
	CHANGE_MONTH = 'CHANGE_MONTH',
	CHANGE_SCOPE = 'CHANGE_SCOPE',
	GET_SUMMARY = 'GET_SUMMARY',
	GET_SUMMARY_SUCCEEDED = 'GET_SUMMARY_SUCCEEDED',
	GET_SUMMARY_FAILED = 'GET_SUMMARY_FAILED',
	SET_BUDGET = 'SET_BUDGET',
	SET_DATE = 'SET_DATE',
	SET_FILTER = 'SET_FILTER',
}

export type Action =
	| {
		type: ActionType.SET_DATE
		initialDate: moment.Moment
		endDate: moment.Moment
	}
	| {
		type: ActionType.SET_BUDGET
		yearlyBudget: number
	}
	| {
		type: ActionType.GET_SUMMARY
		// initialDate: moment.Moment
	}
	| {
		type: ActionType.GET_SUMMARY_SUCCEEDED
		summary: SharedTypes.Summary
	}
	| {
		type: ActionType.GET_SUMMARY_FAILED
	}
	| {
		type: ActionType.CHANGE_MONTH
		backwards: boolean
		summary: SharedTypes.Summary | null
	}
	| {
		type: ActionType.CHANGE_SCOPE
		scope: SharedTypes.Scope
		summary: SharedTypes.Summary | null
	}
	| {
		type: ActionType.SET_FILTER
		filter: SharedTypes.Filter | null
	}

export const setDates = (initialDate: moment.Moment, endDate: moment.Moment): Action => {
	return {
		type: ActionType.SET_DATE,
		initialDate,
		endDate,
	}
}

export const setBudget = (yearlyBudget: number): Action => {
	return {
		type: ActionType.SET_BUDGET,
		yearlyBudget,
	}
}

export const getSummary = (): Action => {
	return {
		// initialDate,
		type: ActionType.GET_SUMMARY,
	}
}

export const getSummarySucceded = (summary: SharedTypes.Summary): Action => {
	return {
		type: ActionType.GET_SUMMARY_SUCCEEDED,
		summary,
	}
}

export const getSummaryFailed = (): Action => {
	return {
		type: ActionType.GET_SUMMARY_FAILED,
	}
}

export const changeMonth = (backwards: boolean): Action => {
	return {
		type: ActionType.CHANGE_MONTH,
		backwards,
		summary: null,
	}
}

export const changeScope = (scope: SharedTypes.Scope): Action => {
	return {
		type: ActionType.CHANGE_SCOPE,
		scope,
		summary: null,
	}
}

export const setFilter = (filter: SharedTypes.Filter | null): Action => {
	return {
		type: ActionType.SET_FILTER,
		filter,
	}
}
