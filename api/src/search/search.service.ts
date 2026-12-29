import { Injectable } from '@nestjs/common';
import { pageAt } from '../common/paging.js';
import { fold } from '../common/search-text.js';
import { sortByName } from '../common/sorting.js';
import { withVisibleCover } from '../covers/cover-fields.js';
import { RatingsService } from '../ratings/ratings.service.js';
import { isOneMistakeAway } from './one-mistake.js';
import { SearchPageDto } from './search.dto.js';
import { SearchRepository, Wanted } from './search.repository.js';
import type { Sort } from './sort.pipe.js';

const PAGE_SIZE = 50;
const MAX_SEARCH_LENGTH = 100;
const MAX_NUMBER = 2 ** 31 - 1;

@Injectable()
export class SearchService {
  constructor(
    private readonly repository: SearchRepository,
    private readonly ratings: RatingsService,
  ) {}

  async search(
    text: string,
    wantedPage: number,
    sort?: Sort,
  ): Promise<SearchPageDto> {
    const words = wordsOf(text);
    let wanted = words.map(exactly);
    let total = await this.repository.count(wanted);
    let isGuess = false;
    if (total === 0 && words.some(mayHaveMistake)) {
      wanted = await this.withMistakes(words);
      total = await this.repository.count(wanted);
      isGuess = total > 0;
    }

    const { page, lastPage, skip } = pageAt(wantedPage, total, PAGE_SIZE);
    const editions = await this.repository.findPage(
      wanted,
      skip,
      PAGE_SIZE,
      sort,
    );
    const summaryOf = await this.ratings.findSummaries(
      editions.map(({ workId }) => workId),
    );
    const items = editions.map(
      ({ id: _id, workId, series, authors, ...edition }) => {
        const { publisher, ...seriesLink } = series;
        return {
          ...withVisibleCover(edition),
          series: seriesLink,
          publisher,
          authors: sortByName(
            authors.map(({ author, role }) => ({ name: author.name, role })),
          ),
          rating: summaryOf(workId),
        };
      },
    );
    return { items, total, page, lastPage, isGuess };
  }

  private async withMistakes(words: string[]) {
    const known = await this.repository.findWords();
    return words.map((word) => {
      const { patterns, number } = exactly(word);
      const similar = mayHaveMistake(word)
        ? known.filter((other) => isOneMistakeAway(word, other))
        : [];
      return { patterns: [...patterns, ...similar.map(wholeWord)], number };
    });
  }
}

function wordsOf(text: string) {
  // By letters, because slice() could cut one in half.
  const folded = fold(Array.from(text).slice(0, MAX_SEARCH_LENGTH).join(''));
  return folded === '' ? [] : [...new Set(folded.split(' '))];
}

// A folded word has only letters and digits, so nothing in it is special for LIKE.
const wholeWord = (word: string) => `% ${word} %`;
const wordStart = (word: string) => `% ${word}%`;

function exactly(word: string): Wanted {
  if (!/^[0-9]+$/.test(word)) {
    return { patterns: [wordStart(word)], number: null };
  }
  const number = Number(word);
  return {
    patterns: [wholeWord(word)],
    number: number <= MAX_NUMBER ? number : null,
  };
}

/** Digits, and letters that cannot be folded, must be typed exactly. */
const mayHaveMistake = (word: string) => /^[a-z]{4,}$/.test(word);
