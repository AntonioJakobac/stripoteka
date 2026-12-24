import { averageOf } from './average.js';

describe('averageOf', () => {
  it.each([
    [0, 0, null],
    [5, 1, 5],
    [17, 4, 4.3],
    [87, 20, 4.4],
    [21, 20, 1.1],
    [13, 3, 4.3],
    [14, 3, 4.7],
    [4349, 1000, 4.3],
  ])('rule 4: %d from %d ratings is %d', (sum, count, average) => {
    expect(averageOf(sum, count)).toBe(average);
  });
});
