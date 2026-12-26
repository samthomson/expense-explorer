import * as SharedTypes from '@shared/declarations'
import moment from 'moment'

export namespace Store {
	export type App = {
		// initialDate: number // unix epoch - milliseconds
		initialDate: moment.Moment
		endDate: moment.Moment
		summary: SharedTypes.Summary | null
		summaryFailed: boolean
		filter: SharedTypes.Filter | null
		scope: SharedTypes.Scope // month / year / custom
		yearlyBudget?: number
	}
}
