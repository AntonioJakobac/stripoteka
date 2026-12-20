import { Injectable, PipeTransform } from '@nestjs/common';

/** Anything that is not a page number opens the first page. */
@Injectable()
export class PagePipe implements PipeTransform<unknown, number> {
  transform(value: unknown) {
    return typeof value === 'string' && /^[1-9]\d{0,5}$/.test(value)
      ? Number(value)
      : 1;
  }
}
