import { Injectable, PipeTransform } from '@nestjs/common';

/** Tidies a search, so it is found in any letter case. A repeated `?q=` is no search. */
@Injectable()
export class SearchPipe implements PipeTransform<unknown, string> {
  transform(value: unknown) {
    return typeof value === 'string'
      ? value
          .normalize()
          .replace(/[\s\p{Cc}]+/gu, ' ')
          .trim()
          .toLowerCase()
      : '';
  }
}
