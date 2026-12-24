import Link from 'next/link';
import { monthAndYear } from '@/lib/member-since';
import { profilePath } from '@/lib/profile-path';
import { SHELVES } from '@/lib/shelves';
import type { Profile } from '@/services/http/profiles';
import type { Shelf } from '@/services/http/shelves';

export type Viewer = 'owner' | 'other' | 'unknown';

type Props = { profile: Profile; shelf: Shelf; viewer: Viewer };

export function ProfileHeader({ profile, shelf, viewer }: Props) {
  const { slug, shelfName, memberSince, counts } = profile;

  return (
    <div className="flex flex-wrap items-end gap-x-10 gap-y-5.5 pt-11 pb-6">
      <div className="min-w-0 flex-[1_1_340px]">
        <h1 className="mb-1.5 font-extrabold text-[clamp(32px,4.6vw,54px)] leading-[1.08]">
          {viewer === 'owner' ? 'Moje police' : `Police: ${shelfName}`}
        </h1>
        <p className="text-lg">Na Stripoteci od {monthAndYear(memberSince)}</p>
        {viewer === 'other' && (
          <p className="mt-3 w-fit rounded-control border border-field bg-paper px-5 py-2">
            Gledaš tuđe police. Javne su, ali samo vlasnik može da ih menja.
          </p>
        )}
      </div>
      <nav aria-label="Police" className="flex flex-wrap gap-2.5">
        {SHELVES.map(([name, label]) => (
          <Link
            key={name}
            href={profilePath(slug, name)}
            prefetch={false}
            aria-current={name === shelf ? 'page' : undefined}
            className={`rounded-control border px-4.5 leading-[50px] font-extrabold no-underline ${name === shelf ? 'border-petrol bg-petrol text-white hover:text-white' : 'border-field bg-paper'}`}
          >
            {label} {counts[name]}
          </Link>
        ))}
      </nav>
    </div>
  );
}
