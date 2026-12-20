import { toSlug } from '@stripoteka/schemas';

type Edition = { title: string; number: number | null };

/** "kapetan-bura-12", or the title after the series when there is no number. */
export function editionSlug(seriesName: string, { title, number }: Edition) {
  const series = toSlug(seriesName);
  if (number !== null) {
    return `${series}-${number}`;
  }
  const own = toSlug(title);
  return own === series ? series : `${series}-${own}`;
}
