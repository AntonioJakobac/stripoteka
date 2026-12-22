import type { Schemas } from '@/services/http/api-base';
import type { ImportRow } from '@/services/http/admin';

/** A place in the file is a row in CSV, and an item in JSON. */
export type PlaceWords = { one: string; label: string; inside: string };

const ROW: PlaceWords = { one: 'red', label: 'Red', inside: 'redu' };
const ITEM: PlaceWords = { one: 'stavka', label: 'Stavka', inside: 'stavci' };

export const placeWordsFor = (fileName: string) =>
  /\.json$/i.test(fileName) ? ITEM : ROW;

export const comicName = ({
  seriesName,
  number,
  title,
}: Pick<ImportRow, 'seriesName' | 'number' | 'title'>) =>
  `${seriesName}${number === null ? '' : ` ${number}`}, ${title}`;

/** What happens with the story that the file names. */
export function workText(
  { kind, title, row, edition }: Schemas['ImportWorkDto'],
  words: PlaceWords,
) {
  switch (kind) {
    case 'SAME_AS_EDITION':
      return `Ista priča kao: ${edition ? comicName(edition) : title}`;
    case 'SAME_AS_ROW':
      return `Ista priča kao ${words.one} ${row}`;
    case 'NEW':
      return `Novo delo: ${title}`;
    case 'KEPT':
      return `Ostaje kod svog dela: ${title}. Vezu menja samo forma.`;
  }
}
