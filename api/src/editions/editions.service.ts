import { Injectable, NotFoundException } from '@nestjs/common';
import { compareNumbers, compareText, sortByName } from '../common/sorting.js';
import { withVisibleCover } from '../covers/cover-fields.js';
import { RatingsService } from '../ratings/ratings.service.js';
import { EditionDto } from './editions.dto.js';
import { EditionsRepository } from './editions.repository.js';

@Injectable()
export class EditionsService {
  constructor(
    private readonly repository: EditionsRepository,
    private readonly ratings: RatingsService,
  ) {}

  async findOne(slug: string): Promise<EditionDto> {
    const edition = await this.repository.findBySlug(slug);
    if (!edition) {
      throw new NotFoundException();
    }

    const { work, series, authors, ...rest } = withVisibleCover(edition);
    const { publisher, ...seriesLink } = series;
    const summaryOf = await this.ratings.findSummaries([work.id]);
    return {
      ...rest,
      description: work.description,
      series: seriesLink,
      publisher,
      authors: sortByName(
        authors.map(({ author, role }) => ({ name: author.name, role })),
      ),
      rating: summaryOf(work.id),
      otherEditions: work.editions
        .toSorted(
          (a, b) =>
            compareNumbers(a.year, b.year) || compareText(a.title, b.title),
        )
        .map(({ series: other, ...item }) => ({
          ...withVisibleCover(item),
          publisher: other.publisher,
        })),
    };
  }
}
