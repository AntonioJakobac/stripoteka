import {
  adminAuthorsApi,
  adminPublishersApi,
  adminSeriesApi,
} from '@/services/http/admin';

/** Everything that the form for a comic offers to choose from, for a page made on the server. */
export async function getEditionChoices(cookie: string) {
  const [series, publishers, authors] = await Promise.all([
    adminSeriesApi.getList(cookie),
    adminPublishersApi.getList(cookie),
    adminAuthorsApi.getList(cookie),
  ]);
  return { series, publishers, authors: authors.map(({ name }) => name) };
}
