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

/** A 404 from the API opens the "Nema te stranice" page. */
export async function orNotFound<Data>(request: Promise<Data>): Promise<Data> {
  try {
    return await request;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      notFound();
    }
    throw error;
  }
}

/** The same as pageData, for a page that may not exist. */
export const pageDataBySlug = <Data>(load: (slug: string) => Promise<Data>) =>
  pageData((slug: string) => orNotFound(load(slug)));
