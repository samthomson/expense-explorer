import moment from 'moment'
import * as React from 'react'
import { connect } from 'react-redux'
import { Action, getSummary as getSummaryAction, setDates as setDatesAction } from 'src/redux/actions'
import { Store } from 'src/redux/store'

interface IProps {
	initialDate: moment.Moment
	endDate: moment.Moment
	getSummary: () => void
	setDates: (initialDate: moment.Moment, endDate: moment.Moment) => void
}

const DateEntry: React.StatelessComponent<IProps> = ({
	initialDate,
	endDate,
	getSummary,
	setDates
}) => {

	const CLIENT_DATE_FORMAT = 'DD/MM/YYYY'

	const [firstDate, setFirstDate] = React.useState(initialDate.format(CLIENT_DATE_FORMAT))
	const [secondDate, setSecondDate] = React.useState(endDate.format(CLIENT_DATE_FORMAT))

	// strict parsing: only well-formed DD/MM/YYYY dates, start on or before end, can be submitted
	const parsedStartDate = moment(firstDate, CLIENT_DATE_FORMAT, true)
	const parsedEndDate = moment(secondDate, CLIENT_DATE_FORMAT, true)
	const isValid = parsedStartDate.isValid() && parsedEndDate.isValid() && !parsedStartDate.isAfter(parsedEndDate)

	const updateDates = () => {
		setDates(parsedStartDate, parsedEndDate)
		getSummary()
	}

	return (
		<React.Fragment>
			<input type="text" value={firstDate} onChange={e => setFirstDate(e.currentTarget.value)} />
			<input type="text" value={secondDate} onChange={e => setSecondDate(e.currentTarget.value)} />
			<button type="submit" onClick={updateDates} disabled={!isValid}>update</button>
			{!isValid && <span> dates as DD/MM/YYYY, start on or before end</span>}
		</React.Fragment>
	)
}

const mapStateToProps = (state: Store.App) => {
	return {
		initialDate: state.initialDate,
		endDate: state.endDate,
	}
}

const mapDispatchToProps = (dispatch: React.Dispatch<Action>) => ({
	getSummary: () => dispatch(getSummaryAction()),
	setDates: (initialDate: moment.Moment, endDate: moment.Moment) =>
		dispatch(setDatesAction(initialDate, endDate)),
})

export default connect(mapStateToProps, mapDispatchToProps)(DateEntry)
