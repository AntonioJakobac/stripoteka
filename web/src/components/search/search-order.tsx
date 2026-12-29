import { useTranslations } from 'next-intl';
import { ChoiceLinks } from '@/components/choice-links';
import { listPath } from '@/lib/search-query';
import { SORTS } from '@/lib/search-sort';

type Props = { search: string; current: (typeof SORTS)[number] };

export function SearchOrder({ search, current }: Props) {
  const t = useTranslations('Search');

  return (
    <div className="mb-6">
      <ChoiceLinks
        label={t('order')}
        choices={SORTS.map(({ sort, name, text }) => ({
          href: listPath('/pretraga', search, undefined, name),
          text: t(text),
          isCurrent: sort === current.sort,
        }))}
      />
      {current.sort === 'rating' && <p className="mt-3">{t('ratingNote')}</p>}
    </div>
  );
}
