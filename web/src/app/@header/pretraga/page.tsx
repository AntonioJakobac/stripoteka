import { SiteHeader } from '@/components/site-header';

/** The page for searching has its own, bigger field. */
export default function SearchPageHeader() {
  return <SiteHeader withSearch={false} />;
}
