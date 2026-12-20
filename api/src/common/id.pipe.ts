import { Injectable, NotFoundException, PipeTransform } from '@nestjs/common';

const MAX_ID = 2 ** 31 - 1;

/** Anything that cannot be an id cannot exist, so it never reaches the database. */
@Injectable()
export class IdPipe implements PipeTransform<string, number> {
  transform(value: string) {
    if (!/^[1-9]\d{0,9}$/.test(value) || Number(value) > MAX_ID) {
      throw new NotFoundException();
    }
    return Number(value);
  }
}
