import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { profilePath } from '@/lib/profile-path';
import { SHELVES } from '@/lib/shelves';
import type { Profile } from '@/services/http/profiles';
import type { Shelf } from '@/services/http/shelves';

export type Viewer = 'owner' | 'other' | 'unknown';

type Props = { profile: Profile; shelf: Shelf; viewer: Viewer };

export function ProfileHeader({ profile, shelf, viewer }: Props) {
  const t = useTranslations('Profile');
  const shelfLabel = useTranslations('Shelves');
  const { slug, shelfName, memberSince, counts } = profile;
  const [year, month] = memberSince.split('-');

  return (
    <div className="flex flex-wrap items-end gap-x-10 gap-y-5.5 pt-11 pb-6">
      <div className="min-w-0 flex-[1_1_340px]">
        <h1 className="mb-1.5 font-extrabold text-[clamp(32px,4.6vw,54px)] leading-[1.08]">
          {viewer === 'owner' ? t('ownTitle') : t('title', { name: shelfName })}
        </h1>
        <p className="text-lg">
          {t('memberSince', { month: `m${month}`, year })}
        </p>
        {viewer === 'other' && (
          <p className="mt-3 w-fit rounded-control border border-field bg-paper px-5 py-2">
            {t('foreign')}
          </p>
        )}
      </div>
      <nav aria-label={t('shelves')} className="flex flex-wrap gap-2.5">
        {SHELVES.map((name) => (
          <Link
            key={name}
            href={profilePath(slug, name)}
            prefetch={false}
            aria-current={name === shelf ? 'page' : undefined}
            className={`rounded-control border px-4.5 leading-[50px] font-extrabold no-underline ${name === shelf ? 'border-petrol bg-petrol text-white hover:text-white' : 'border-field bg-paper'}`}
          >
            {shelfLabel(name)} {counts[name]}
          </Link>
        ))}
      </nav>
    </div>
  );
}
