/** Whether one letter is wrong, missing or extra, or two next to each other are swapped. */
export function isOneMistakeAway(typed: string, word: string) {
  const a = Array.from(typed);
  const b = Array.from(word);
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) {
    start++;
  }
  const restOf = (letters: string[], skipped: number) =>
    letters.slice(start + skipped).join('');
  return (
    restOf(a, 1) === restOf(b, 1) ||
    restOf(a, 1) === restOf(b, 0) ||
    restOf(a, 0) === restOf(b, 1) ||
    (a[start] === b[start + 1] &&
      a[start + 1] === b[start] &&
      restOf(a, 2) === restOf(b, 2))
  );
}
