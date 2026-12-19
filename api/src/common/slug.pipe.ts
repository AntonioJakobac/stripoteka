import { Injectable, NotFoundException, PipeTransform } from '@nestjs/common';

/** Anything that cannot be a slug cannot exist, so it never reaches the database. */
@Injectable()
export class SlugPipe implements PipeTransform<string, string> {
  transform(value: string) {
    if (!/^[a-z0-9-]+$/.test(value)) {
      throw new NotFoundException();
    }
    return value;
  }
}
