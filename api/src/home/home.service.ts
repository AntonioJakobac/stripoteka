import { Injectable } from '@nestjs/common';
import { ourDate } from '../common/our-date.js';
import { withVisibleCover } from '../covers/cover-fields.js';
import { averageOf } from '../ratings/average.js';
import { HomeDto } from './home.dto.js';
import { HomeRepository } from './home.repository.js';

const MAX_NEWEST = 5;
const MAX_TOP_RATED = 4;
const MAX_REVIEWS = 3;

@Injectable()
export class HomeService {
  constructor(private readonly repository: HomeRepository) {}

  async find(): Promise<HomeDto> {
    const now = new Date();
    const thisYear = Number(ourDate(now).slice(0, 'yyyy'.length));
    const [newest, topRated, reviews] = await Promise.all([
      this.repository.findNewest(thisYear, MAX_NEWEST),
      this.repository.findTopRated(MAX_TOP_RATED),
      this.repository.findReviews(MAX_REVIEWS),
    ]);
    return {
      asOf: now.getTime(),
      newest: newest.map(({ id: _id, series, ...edition }) => ({
        ...withVisibleCover(edition),
        seriesName: series.name,
        publisherName: series.publisher.name,
      })),
      topRated: topRated.flatMap(({ sum, count, editions }) =>
        editions.map(({ series, ...edition }) => ({
          ...withVisibleCover(edition),
          seriesName: series.name,
          rating: { average: averageOf(sum, count), count },
        })),
      ),
      reviews: reviews.flatMap(({ user, work, review, ...rating }) =>
        work.editions.map(({ series, ...edition }) => ({
          ...rating,
          ...user,
          review: review!,
          edition: { ...edition, seriesName: series.name },
        })),
      ),
    };
  }
}
