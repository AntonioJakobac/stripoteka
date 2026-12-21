import { ApiProperty } from '@nestjs/swagger';
import { ApiErrorDto } from '../common/api-error.dto.js';

export const ROW_KINDS = ['NEW', 'CHANGED', 'UNCHANGED'] as const;
export const WORK_KINDS = [
  'SAME_AS_EDITION',
  'SAME_AS_ROW',
  'NEW',
  'KEPT',
] as const;
export const CHANGED_FIELDS = [
  'title',
  'year',
  'pageCount',
  'authors',
] as const;

/** Another comic that an error is about. */
export class ImportOtherDto {
  /** Missing when that comic is in the catalog and not in the file. */
  row?: number;
  title: string;
  number: number | null;
}

/** For an error in a column, `field` is the name of that column in the file. */
export class ImportErrorDto extends ApiErrorDto {
  /** As Excel counts them, or the place in a JSON list. Missing for the whole file. */
  row?: number;
  other?: ImportOtherDto;
}

export class ImportErrorsDto {
  errors: ImportErrorDto[];
}

export class ImportNameDto {
  name: string;
  /** A name in the catalog that differs only in signs or accents. */
  similarTo: string | null;
}

export class ImportSeriesDto extends ImportNameDto {
  publisherName: string;
  /** The publisher of the series in `similarTo`. */
  similarPublisherName: string | null;
}

export class ImportChangeDto {
  @ApiProperty({ enum: CHANGED_FIELDS })
  field: (typeof CHANGED_FIELDS)[number];
  /** Authors are written as in the file. */
  old: string | null;
  new: string;
}

export class ImportWorkEditionDto {
  seriesName: string;
  number: number | null;
  title: string;
}

/** What happens with the story when the file names one. */
export class ImportWorkDto {
  /** KEPT means that the comic stays with its story, although the file names another. */
  @ApiProperty({ enum: WORK_KINDS })
  kind: (typeof WORK_KINDS)[number];
  title: string;
  /** Only for SAME_AS_ROW. */
  row: number | null;
  /** Only for SAME_AS_EDITION. */
  edition: ImportWorkEditionDto | null;
}

export class ImportRowDto {
  row: number;
  @ApiProperty({ enum: ROW_KINDS })
  kind: (typeof ROW_KINDS)[number];
  publisherName: string;
  seriesName: string;
  title: string;
  number: number | null;
  year: number | null;
  pageCount: number | null;
  /** Written as in the file. */
  authors: string;
  changes: ImportChangeDto[];
  work: ImportWorkDto | null;
}

export class ImportPreviewDto {
  /** Sent back with the file, to save exactly what was shown. */
  fingerprint: string;
  added: number;
  changed: number;
  unchanged: number;
  /** Only the ones that are not in the catalog yet. */
  publishers: ImportNameDto[];
  series: ImportSeriesDto[];
  authors: ImportNameDto[];
  /** Unchanged comics are here only when there is something to say about their story. */
  rows: ImportRowDto[];
}

export class ImportResultDto {
  added: number;
  changed: number;
}
