
import * as SharedTypes from '@shared/declarations'
import moment from 'moment'
import * as React from 'react'
// @ts-ignore
import { Line as LineChart} from 'react-chartjs'

interface IProps {
	initialDate: moment.Moment
	scope: SharedTypes.Scope
	summary: SharedTypes.Summary
	timeunits: SharedTypes.TimeUnit[]
}

const SpendingOverTime: React.StatelessComponent<IProps> = ({
	initialDate,
	scope,
	summary,
	timeunits
}) => {

	if (timeunits.length === 0) {
		return <React.Fragment>awaiting data</React.Fragment>
	}

	const chartOptions = {
		responsive: true,
		maintainAspectRatio: false,
		scales: {
			yAxes: [
				{
					ticks: {
						beginAtZero: true,
					},
				},
			],
		},
	}

	const spendingTotals: number[] = timeunits.map(unit =>
		Number(unit.total),
	)
	const dataLabels = timeunits.map(unit => {
		// make nice date rendered label
		if (scope === 'month') {
			// create from currently selected date so that we can correctly render the number of that months days on the x axis
			return moment(initialDate) 
				.date(Number(unit.date))
				.format('Do')
		}
		if (scope === 'year') {
			// a year only ever has 12 months..
			return moment() 
				.month(Number(unit.date) - 1)
				.format('MMM')
		}
		// custom
		return moment(unit.date, 'MM/DD/Y').format('DD/MM/YY')
	})

	const datasets = [
		{
			label: 'Spending over time',
			fillColor: 'rgba(151,187,205,0.2)',
			strokeColor: 'rgba(151,187,205,1)',
			pointColor: 'rgba(151,187,205,1)',
			pointStrokeColor: '#fff',
			pointHighlightFill: '#fff',
			pointHighlightStroke: 'rgba(151,187,205,1)',
			data: spendingTotals,
		},
	]

	if (summary.projectedSpendingOverTime) {
		// render projection data too
		const projectionTotals = summary.projectedSpendingOverTime.map(
			item => Number(item.total.toFixed(2)),
		)

		datasets.push({
			label: 'Projected Spending',
			fillColor: 'rgba(220,220,220,0.2)',
			strokeColor: 'rgba(220,220,220,1)',
			pointColor: 'rgba(220,220,220,1)',
			pointStrokeColor: '#fff',
			pointHighlightFill: '#fff',
			pointHighlightStroke: 'rgba(220,220,220,1)',
			data: projectionTotals,
		})

		// console.log(projectionTotals)
		// and if they have a target adjusted forecast
		if (summary.prospectiveBudgetForForecast) {
			// render projection data too
			// const adjustedProjection = this.props.summary.projectedSpendingOverTime.map(item => this.props.summary.prospectiveBudgetForForecast)
			// console.log(adjustedProjection)
			// not working :(
			// datasets.push(
			// 	{
			// 		label: "Adjusted budget",
			// 		fillColor: "rgba(50,50,50,0.2)",
			// 		strokeColor: "rgba(50,50,50,1)",
			// 		pointColor: "rgba(50,50,50,1)",
			// 		pointStrokeColor: "#fff",
			// 		pointHighlightFill: "#fff",
			// 		pointHighlightStroke: "rgba(50,50,50,1)",
			// 		data: adjustedProjection,
			// 	}
			// )
		}
	}

	const chartData = {
		labels: dataLabels,
		datasets,
	}

	return (
		<div>
			<LineChart
				data={chartData}
				options={chartOptions}
				width="100%"
				height="300"
				// redraw avoids a react-chartjs v1 crash when the incoming data
				// has more datasets than the live chart (e.g. projection appears)
				redraw={true}
			/>
		</div>
	)
}

export default SpendingOverTime


