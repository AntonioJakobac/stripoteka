import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { cache } from 'react';
import { ApiError } from '@/services/http/api-base';

/**
 * Prepares a service call for a server page: a 404 opens the "Nema te stranice" page,
 * and a page and its metadata share one request.
 */
export const pageData = <Args extends unknown[], Data>(
  load: (...args: Args) => Promise<Data>,
) =>
  cache(async (...args: Args): Promise<Data> => {
    // Without this, Next would save the page during the build and never ask the API again.
    await connection();
    try {
      return await load(...args);
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        notFound();
      }
      throw error;
    }
  });
