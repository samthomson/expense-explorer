export const mode = (numbers: number[]): number[] => {
	if (
		numbers.filter(
			(x: number, index: number) =>
				numbers.indexOf(x) == index,
		).length == numbers.length
	)
		return numbers
	else {
		const sortedValues = numbers.sort((x: number, index: number) => x - index)

		const someNulledValues = sortedValues.map((x: number, index: number) =>
			numbers.indexOf(x) !== index ? x : null,
		)
		const numericOnly: number[] = someNulledValues.filter((x: number | null) => x !== null) as number[]


		return mode(numericOnly)
	}
}

export const median = (values: number[]): number => {
	if (values.length === 0) return 0

	values.sort((a, b) => {
		return a - b
	})

	const half = Math.floor(values.length / 2)

	if (values.length % 2) return values[half]

	return (values[half - 1] + values[half]) / 2
}
