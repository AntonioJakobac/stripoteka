/**
 * The average with one decimal, where exactly a half goes up: 4.35 becomes 4.4.
 * It rounds a fraction of whole numbers, because 4.35 itself is stored as a bit less.
 */
export const averageOf = (sum: number, count: number) =>
  count === 0 ? null : Math.floor((20 * sum + count) / (2 * count)) / 10;
