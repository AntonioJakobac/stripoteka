import { Injectable, NotFoundException } from '@nestjs/common';
import { Shelf } from '../generated/prisma/enums.js';
import { orRefuse } from '../prisma/refusals.js';
import { DatedShelvesDto, SeriesShelvesDto } from './shelves.dto.js';
import { ShelvesRepository } from './shelves.repository.js';

@Injectable()
export class ShelvesService {
  constructor(private readonly repository: ShelvesRepository) {}

  async add(
    userId: number,
    editionId: number,
    shelf: Shelf,
  ): Promise<DatedShelvesDto> {
    await orRefuse(this.repository.add(userId, editionId, shelf), {
      linked: new NotFoundException(),
    });
    return this.findEdition(userId, editionId);
  }

  async remove(
    userId: number,
    editionId: number,
    shelf: Shelf,
  ): Promise<DatedShelvesDto> {
    await this.repository.remove(userId, editionId, shelf);
    return this.findEdition(userId, editionId);
  }

  async findEdition(
    userId: number,
    editionId: number,
  ): Promise<DatedShelvesDto> {
    const asOf = Date.now();
    const edition = await this.repository.findEdition(userId, editionId);
    if (!edition) {
      throw new NotFoundException();
    }
    return { ...shelvesOf(edition.shelfItems), asOf };
  }

  async findSeries(
    userId: number,
    seriesId: number,
  ): Promise<SeriesShelvesDto> {
    const asOf = Date.now();
    const series = await this.repository.findSeries(userId, seriesId);
    if (!series) {
      throw new NotFoundException();
    }
    return {
      asOf,
      editions: series.editions.map(({ id, shelfItems }) => ({
        editionId: id,
        ...shelvesOf(shelfItems),
      })),
    };
  }
}

function shelvesOf(items: { shelf: Shelf }[]) {
  const has = (wanted: Shelf) => items.some(({ shelf }) => shelf === wanted);
  return {
    owned: has(Shelf.OWNED),
    read: has(Shelf.READ),
    wanted: has(Shelf.WANTED),
  };
}
