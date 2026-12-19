import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { cache } from 'react';
import { ApiError } from '@/services/http/api-base';

/** Prepares a service call for a server page. A page and its metadata share one request. */
export const pageData = <Args extends unknown[], Data>(
  load: (...args: Args) => Promise<Data>,
) =>
  cache(async (...args: Args): Promise<Data> => {
    // Without this, Next would save the page during the build and never ask the API again.
    await connection();
    return load(...args);
  });

/** The same, for a page that may not exist: a 404 opens the "Nema te stranice" page. */
export const pageDataBySlug = <Data>(load: (slug: string) => Promise<Data>) =>
  pageData(async (slug: string) => {
    try {
      return await load(slug);
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        notFound();
      }
      throw error;
    }
  });
