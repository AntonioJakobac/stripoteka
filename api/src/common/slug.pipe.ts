import { Injectable, NotFoundException, PipeTransform } from '@nestjs/common';

const SLUG = /^[a-z0-9-]+$/;

/** Anything that cannot be a slug cannot exist, so it never reaches the database. */
@Injectable()
export class SlugPipe implements PipeTransform<string, string> {
  transform(value: string) {
    if (!SLUG.test(value)) {
      throw new NotFoundException();
    }
    return value;
  }
}

/** For a filter: anything that cannot be a slug filters nothing. */
@Injectable()
export class OptionalSlugPipe implements PipeTransform<
  unknown,
  string | undefined
> {
  transform(value: unknown) {
    return typeof value === 'string' && SLUG.test(value) ? value : undefined;
  }
}
