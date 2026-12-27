import { useTranslations } from 'next-intl';
import type { ImportPreview } from '@/services/http/admin';

type Item = { name: string; publisher?: string; similarTo: string | null };

/** The names that the import would add, where a typing mistake is easy to notice. */
export function ImportNews({ preview }: { preview: ImportPreview }) {
  const t = useTranslations('Import');
  const records = useTranslations('Records');
  const groups: { title: string; items: Item[] }[] = [
    { title: records('publisher.list'), items: preview.publishers },
    {
      title: records('series.list'),
      items: preview.series.map((series) => ({
        name: series.name,
        publisher: series.publisherName,
        similarTo:
          series.similarTo &&
          [series.similarTo, series.similarPublisherName]
            .filter(Boolean)
            .join(', '),
      })),
    },
    { title: records('author.list'), items: preview.authors },
  ].filter(({ items }) => items.length > 0);

  if (groups.length === 0) {
    return null;
  }
  return (
    <section aria-labelledby="import-news" className="mt-8">
      <h2
        id="import-news"
        className="mb-1.5 text-2xl leading-tight font-extrabold"
      >
        {t('news')}
      </h2>
      <p className="mb-4">{t('newsText')}</p>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,260px),1fr))] items-start gap-5">
        {groups.map(({ title, items }) => (
          <div
            key={title}
            className="min-w-0 rounded-card border border-line bg-white px-6 py-5"
          >
            <h3 className="mb-2.5 text-[19px] leading-[1.3] font-extrabold">
              {title}
            </h3>
            <ul className="grid gap-2.5">
              {items.map(({ name, publisher, similarTo }) => (
                <li key={`${publisher}/${name}`} className="min-w-0">
                  <b>{name}</b>
                  {publisher && (
                    <span className="block text-[15px]">{publisher}</span>
                  )}
                  {similarTo && (
                    <span className="mt-1 block w-fit rounded-control border border-field bg-sand px-3 text-[15px] font-extrabold">
                      {t('similarTo', { name: similarTo })}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
