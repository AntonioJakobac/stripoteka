import { Injectable, PipeTransform } from '@nestjs/common';

export const SORTS = ['rating', 'year'] as const;
export type Sort = (typeof SORTS)[number];

/** Anything else, also a repeated `?sort=`, is the usual order. */
@Injectable()
export class SortPipe implements PipeTransform<unknown, Sort | undefined> {
  transform(value: unknown) {
    return SORTS.find((sort) => sort === value);
  }
}
