import { Injectable, NotFoundException } from '@nestjs/common';
import { pageAt } from '../common/paging.js';
import { compareEditions, compareText } from '../common/sorting.js';
import { withVisibleCover } from '../covers/cover-fields.js';
import { Shelf } from '../generated/prisma/enums.js';
import { ProfileDto, SeriesProgressDto } from './profile.dto.js';
import { ProfileRepository } from './profile.repository.js';
import { type SpineEdition, spinesOf } from './spines.js';

const SERIES_ON_PAGE = 20;
const WANTED_ON_PAGE = 50;
const MAX_CLOSEST = 3;
const MAX_LAST_RATINGS = 3;

type Progress = Pick<SeriesProgressDto, keyof SeriesProgressDto>;
type NamedSeries = { id: number; name: string; publisher: { name: string } };

/** Two publishers may have a series with the same name. */
const compareSeries = (a: NamedSeries, b: NamedSeries) =>
  compareText(a.name, b.name) ||
  compareText(a.publisher.name, b.publisher.name) ||
  a.id - b.id;

@Injectable()
export class ProfileService {
  constructor(private readonly repository: ProfileRepository) {}

  async findShelf(
    slug: string,
    shelf: Shelf,
    wantedPage: number,
  ): Promise<ProfileDto> {
    const asOf = Date.now();
    const user = await this.repository.findUser(slug);
    if (!user) {
      throw new NotFoundException();
    }
    const { id: userId, shelfName, createdAt, shelfItems } = user;
    const itemsOn = (wanted: Shelf) =>
      shelfItems.filter((item) => item.shelf === wanted);
    const ownedItems = itemsOn(Shelf.OWNED);
    const owned = new Set(ownedItems.map(({ editionId }) => editionId));
    const read = new Set(itemsOn(Shelf.READ).map((item) => item.editionId));

    const ownedSeries = new Set(
      ownedItems.map((item) => item.edition.seriesId),
    );
    const ownedNumbers = new Map<number, number>();
    for (const { edition } of ownedItems) {
      if (edition.number !== null) {
        const count = ownedNumbers.get(edition.seriesId) ?? 0;
        ownedNumbers.set(edition.seriesId, count + 1);
      }
    }
    const allSeries = (await this.repository.findSeries(userId))
      .toSorted(compareSeries)
      .map(({ _count, publisher: _publisher, ...series }) => ({
        ...series,
        owned: ownedNumbers.get(series.id) ?? 0,
        total: _count.editions,
      }));

    const content =
      shelf === Shelf.WANTED
        ? await this.wantedPage(userId, wantedPage)
        : await this.spinesPage(
            shelf === Shelf.OWNED
              ? allSeries.filter(({ id }) => ownedSeries.has(id))
              : allSeries,
            shelf === Shelf.OWNED ? ownedPlace(owned) : readPlace(owned, read),
            wantedPage,
          );
    return {
      asOf,
      shelfName,
      slug: user.slug,
      memberSince: monthOf(createdAt),
      counts: {
        owned: owned.size,
        read: read.size,
        wanted: itemsOn(Shelf.WANTED).length,
      },
      unread: [...owned].filter((id) => !read.has(id)).length,
      ...content,
      closest: closestToWhole(allSeries),
      lastRatings: await this.lastRatings(userId),
    };
  }

  private async lastRatings(userId: number) {
    const ratings = await this.repository.findLastRatings(
      userId,
      MAX_LAST_RATINGS,
    );
    return ratings.flatMap(({ value, review, work }) =>
      work.editions.map(({ series, ...edition }) => ({
        ...withVisibleCover(edition),
        seriesName: series.name,
        value,
        review,
      })),
    );
  }

  private async spinesPage(
    series: Progress[],
    placeOf: PlaceOf,
    wantedPage: number,
  ) {
    const { page, lastPage, skip } = pageAt(
      wantedPage,
      series.length,
      SERIES_ON_PAGE,
    );
    const onPage = series.slice(skip, skip + SERIES_ON_PAGE);
    const editions = (
      await this.repository.findEditions(onPage.map(({ id }) => id))
    ).toSorted(compareEditions);
    return {
      series: onPage.map((item) => ({
        ...item,
        spines: spinesOf(
          editions
            .filter(({ seriesId }) => seriesId === item.id)
            .map((edition) => ({ ...edition, place: placeOf(edition) })),
        ),
      })),
      editions: [],
      page,
      lastPage,
    };
  }

  private async wantedPage(userId: number, wantedPage: number) {
    const editions = (await this.repository.findWanted(userId)).toSorted(
      (a, b) => compareSeries(a.series, b.series) || compareEditions(a, b),
    );
    const { page, lastPage, skip } = pageAt(
      wantedPage,
      editions.length,
      WANTED_ON_PAGE,
    );
    return {
      series: [],
      editions: editions
        .slice(skip, skip + WANTED_ON_PAGE)
        .map(({ series, year: _year, ...edition }) => ({
          ...withVisibleCover(edition),
          seriesName: series.name,
        })),
      page,
      lastPage,
    };
  }
}

type PlaceOf = (edition: {
  id: number;
  number: number | null;
}) => SpineEdition['place'];

/** Specials without a number are not missed. */
const ownedPlace =
  (owned: Set<number>): PlaceOf =>
  ({ id, number }) =>
    owned.has(id) ? 'shelf' : number === null ? 'none' : 'gap';

const readPlace =
  (owned: Set<number>, read: Set<number>): PlaceOf =>
  ({ id }) =>
    read.has(id) ? 'shelf' : owned.has(id) ? 'gap' : 'none';

/** `series` are already in the order of the alphabet, and sorting keeps it. */
const closestToWhole = (series: Progress[]) =>
  series
    .filter(({ owned, total }) => owned > 0 && owned < total)
    .toSorted(
      (a, b) =>
        b.owned / b.total - a.owned / a.total ||
        a.total - a.owned - (b.total - b.owned),
    )
    .slice(0, MAX_CLOSEST);

/** By our clock, because the last evening of a month is already the next one elsewhere. */
const monthOf = (date: Date) =>
  date
    .toLocaleDateString('sv-SE', { timeZone: 'Europe/Belgrade' })
    .slice(0, 'yyyy-mm'.length);
