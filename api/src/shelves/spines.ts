import type { SpineDto } from './profile.dto.js';

export type SpineEdition = {
  slug: string;
  title: string;
  number: number | null;
  /** 'none' is not shown at all. */
  place: 'shelf' | 'gap' | 'none';
};

/** More gaps in a row than this become one spine. */
const MAX_GAPS = 3;

/** The spines of one series, from its editions in order. */
export function spinesOf(editions: SpineEdition[]): SpineDto[] {
  const spines: SpineDto[] = [];
  let gaps: SpineDto[] = [];
  const closeGaps = () => {
    spines.push(...(gaps.length > MAX_GAPS ? [joined(gaps)] : gaps));
    gaps = [];
  };

  for (const { slug, title, number, place } of editions) {
    if (place === 'none') {
      continue;
    }
    const onShelf = place === 'shelf';
    const spine = {
      onShelf,
      number,
      lastNumber: null,
      count: 1,
      slug,
      title,
    };
    // A joined gap says from which number to which, so only numbers can be joined.
    if (place === 'gap' && number !== null) {
      gaps.push(spine);
      continue;
    }
    closeGaps();
    spines.push(spine);
  }
  closeGaps();
  return spines;
}

const joined = (gaps: SpineDto[]): SpineDto => ({
  onShelf: false,
  number: gaps[0].number,
  lastNumber: gaps[gaps.length - 1].number,
  count: gaps.length,
  slug: null,
  title: null,
});
