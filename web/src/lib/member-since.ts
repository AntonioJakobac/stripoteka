const MONTHS = [
  'januara',
  'februara',
  'marta',
  'aprila',
  'maja',
  'juna',
  'jula',
  'avgusta',
  'septembra',
  'oktobra',
  'novembra',
  'decembra',
];

/** Turns "2026-03" into "marta 2026." */
export function monthAndYear(month: string) {
  const [year, number] = month.split('-');
  return `${MONTHS[Number(number) - 1]} ${year}.`;
}
