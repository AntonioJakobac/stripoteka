import { useTranslations } from 'next-intl';
import { ChoiceLinks } from '@/components/choice-links';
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
      <ChoiceLinks
        label={t('shelves')}
        choices={SHELVES.map((name) => ({
          href: profilePath(slug, name),
          text: `${shelfLabel(name)} ${counts[name]}`,
          isCurrent: name === shelf,
        }))}
      />
    </div>
  );
}
