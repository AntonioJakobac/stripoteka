import { notFound } from 'next/navigation';
import type { components } from './api-types';

type Schemas = components['schemas'];
export type AuthorRole = Schemas['AuthorRole'];
export type EditionAuthor = Schemas['EditionAuthorDto'];
export type SeriesSummary = Schemas['SeriesSummaryDto'];

const API_URL = process.env.API_URL ?? 'http://localhost:3000';

async function get<T>(path: string): Promise<T> {
  const response = await fetch(API_URL + path, { cache: 'no-store' });
  if (response.status === 404) {
    notFound();
  }
  if (!response.ok) {
    throw new Error(`GET ${path} returned ${response.status}`);
  }
  return (await response.json()) as T;
}

export const getAllSeries = () =>
  get<Schemas['SeriesListItemDto'][]>('/series');

export const getSeries = (slug: string) =>
  get<Schemas['SeriesDto']>(`/series/${encodeURIComponent(slug)}`);

export const getPublisher = (slug: string) =>
  get<Schemas['PublisherDto']>(`/publishers/${encodeURIComponent(slug)}`);

export const getEdition = (slug: string) =>
  get<Schemas['EditionDto']>(`/editions/${encodeURIComponent(slug)}`);
