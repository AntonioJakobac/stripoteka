import type { useTranslations } from 'next-intl';
import type { Schemas } from '@/services/http/api-base';
import type { ImportRow } from '@/services/http/admin';

/** A place in the file is a row in CSV, and an item in JSON. Each has its own texts. */
export type FilePlace = 'row' | 'item';

export type ImportTexts = ReturnType<typeof useTranslations<'Import'>>;

export const placeIn = (fileName: string): FilePlace =>
  /\.json$/i.test(fileName) ? 'item' : 'row';

export const comicName = ({
  seriesName,
  number,
  title,
}: Pick<ImportRow, 'seriesName' | 'number' | 'title'>) =>
  `${seriesName}${number === null ? '' : ` ${number}`}, ${title}`;

/** What happens with the story that the file names. */
export function workText(
  { kind, title, row, edition }: Schemas['ImportWorkDto'],
  place: FilePlace,
  t: ImportTexts,
) {
  switch (kind) {
    case 'SAME_AS_EDITION':
      return t('sameStoryAsEdition', {
        name: edition ? comicName(edition) : title,
      });
    case 'SAME_AS_ROW':
      return row !== null && t(`${place}.sameStory`, { row });
    case 'NEW':
      return t('newStory', { title });
    case 'KEPT':
      return t('keptStory', { title });
  }
}
