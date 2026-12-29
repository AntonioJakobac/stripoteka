/** The date by our clock, like "2026-03-31". Elsewhere it may already be the next day. */
export const ourDate = (date: Date) =>
  date.toLocaleDateString('sv-SE', { timeZone: 'Europe/Belgrade' });
