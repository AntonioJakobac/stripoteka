import { notFound } from 'next/navigation';
import { cache } from 'react';
import type { components } from './api-types';

type Schemas = components['schemas'];
export type AuthorRole = Schemas['AuthorRole'];
export type EditionAuthor = Schemas['EditionAuthorDto'];
export type SeriesSummary = Schemas['SeriesSummaryDto'];

const API_URL = process.env.API_URL ?? 'http://localhost:3000';

const TIMEOUT_MS = 5000;

// The page and its metadata ask for the same data; cache() sends one request for both.
const request = cache(async (path: string): Promise<unknown> => {
  const response = await fetch(API_URL + path, {
    cache: 'no-store',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (response.status === 404) {
    notFound();
  }
  if (!response.ok) {
    throw new Error(`GET ${path} returned ${response.status}`);
  }
  return response.json();
});

const get = <T>(path: string) => request(path) as Promise<T>;

export const getAllSeries = () =>
  get<Schemas['SeriesListItemDto'][]>('/series');

export const getSeries = (slug: string) =>
  get<Schemas['SeriesDto']>(`/series/${encodeURIComponent(slug)}`);

export const getPublisher = (slug: string) =>
  get<Schemas['PublisherDto']>(`/publishers/${encodeURIComponent(slug)}`);

export const getEdition = (slug: string) =>
  get<Schemas['EditionDto']>(`/editions/${encodeURIComponent(slug)}`);
