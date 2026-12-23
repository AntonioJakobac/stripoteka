import { Injectable, NotFoundException } from '@nestjs/common';
import { AuthorForm } from '@stripoteka/schemas';
import { nameTaken, stillHas } from '../common/catalog-errors.js';
import { fold } from '../common/search-text.js';
import { sortByName } from '../common/sorting.js';
import { orRefuse } from '../prisma/refusals.js';
import { AdminAuthorDto } from './admin-authors.dto.js';
import { AdminAuthorsRepository } from './admin-authors.repository.js';

const MAX_SUGGESTIONS = 20;

@Injectable()
export class AdminAuthorsService {
  constructor(private readonly repository: AdminAuthorsRepository) {}

  /** Without a search, the whole list; with one, the first few suggestions. */
  async findAll(search: string): Promise<AdminAuthorDto[]> {
    const authors = sortByName(await this.repository.findAll());
    if (search === '') {
      return authors;
    }
    const text = fold(search);
    if (text === '') {
      return [];
    }
    return authors
      .filter(({ name }) => fold(name).includes(text))
      .slice(0, MAX_SUGGESTIONS);
  }

  async findOne(id: number): Promise<AdminAuthorDto> {
    const author = await this.repository.findById(id);
    if (!author) {
      throw new NotFoundException();
    }
    return author;
  }

  create(form: AuthorForm): Promise<AdminAuthorDto> {
    return orRefuse(this.repository.create(form), { duplicate: nameTaken() });
  }

  update(id: number, form: AuthorForm): Promise<AdminAuthorDto> {
    return orRefuse(this.repository.update(id, form), {
      duplicate: nameTaken(),
      missing: new NotFoundException(),
    });
  }

  async delete(id: number) {
    await orRefuse(this.repository.delete(id), {
      linked: stillHas('HAS_EDITIONS'),
      missing: new NotFoundException(),
    });
  }
}
