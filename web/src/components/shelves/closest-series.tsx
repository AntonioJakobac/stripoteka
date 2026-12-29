import Link from 'next/link';
import { useTranslations } from 'next-intl';
import type { Profile } from '@/services/http/profiles';

export function ClosestSeries({ closest }: Pick<Profile, 'closest'>) {
  const t = useTranslations('Profile');

  return (
    <section
      aria-labelledby="closest"
      className="min-w-0 flex-[1_1_min(100%,300px)]"
    >
      <h2
        id="closest"
        className="mb-5 font-extrabold text-[clamp(24px,2.6vw,32px)] leading-tight"
      >
        {t('closest')}
      </h2>
      <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,260px),1fr))] gap-x-12 gap-y-7">
        {closest.map(({ id, slug, name, owned, total }) => (
          <li key={id}>
            <div className="flex justify-between gap-3 font-extrabold">
              <Link href={`/serijal/${slug}`} className="min-w-0">
                {name}
              </Link>{' '}
              <span className="flex-none">
                {t('progress', { owned, total })}
              </span>
            </div>
            <div
              aria-hidden="true"
              className="mt-1.5 h-6.5 border border-line bg-white"
            >
              <div
                className="h-full bg-petrol"
                style={{ width: `${(100 * owned) / total}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
