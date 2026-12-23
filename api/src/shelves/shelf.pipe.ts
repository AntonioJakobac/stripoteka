import { Injectable, NotFoundException, PipeTransform } from '@nestjs/common';
import { Shelf } from '../generated/prisma/enums.js';

/** What a shelf is called in the addresses. */
export const SHELVES: Record<string, Shelf> = {
  owned: Shelf.OWNED,
  read: Shelf.READ,
  wanted: Shelf.WANTED,
};

@Injectable()
export class ShelfPipe implements PipeTransform<string, Shelf> {
  transform(value: string) {
    if (!Object.hasOwn(SHELVES, value)) {
      throw new NotFoundException();
    }
    return SHELVES[value];
  }
}
