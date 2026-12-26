// every field is always returned by the api
export type Summary = {
	spendingByCategory: Category[]
	spendingBySubcategory: Category[]
	spendingOverTime: TimeUnit[]
	// null unless the queried period contains today
	projectedSpendingOverTime: TimeUnit[] | null
	averagePerUnit: number
	medianPerUnit: number
	modePerUnit: number
	projectionForScope: number | null
	expenses: Expense[]
	totalExpenditure: number
	numberOfExpenses: number
	// null unless a budget is set for the current period
	prospectiveBudgetForForecast: number | null
}

export type Expense = {
	amount: number
	vendor: string
	category: string
	subcategory: string
	date: string
}

export type Category = {
	category: string
	expenseCount: number
	percent: number
	total: number
}

export type PossibleTimeUnits = {
	[key: string]: TimeUnit | {}
}

export type TimeUnit = {
	date: string
	total: number
	expenseCount: number
}

export type Filter = {
	term: string // Category, Subcategory
	match: string // food,utility,transport,prepared
}

type ElasticExpense = {
	_source: {
		Date: string,
		Type: string,
		Category: string,
		Subcategory: string,
		Vendor: string,
		Amount: number,
		Fullcategory: string
	}
}

export type CategorySpendingBreakdown = {
	buckets: Array<{
		key: string,
		doc_count: number,
		unit_total: {
			value: number
		}
	}>
}

export type TimeSpendingBreakdown = {
	buckets: Array<{
		key_as_string: string,
		key: number,
		doc_count: number,
		unit_total: {
			value: number
		}
	}>
}

export type ElasticSummaryResponse = {
	body: {
		hits: {
			hits: ElasticExpense[]
		}
		aggregations: {
			category_spending_breakdown: CategorySpendingBreakdown,
			subcategory_spending_breakdown: CategorySpendingBreakdown,
			time_spending_breakdown: TimeSpendingBreakdown
		}
	}
}

export type Scope = 'month' | 'year' | 'custom'

export type GetSummaryInput = {
	date: string,
	scope: Scope,
	filter: Filter | undefined,
	budget?: number,
	endDate?: string
}