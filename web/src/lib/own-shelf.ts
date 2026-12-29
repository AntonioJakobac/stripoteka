import { profilesApi, type Profile } from '@/services/http/profiles';
import { getVisitor } from './visitor';

/** The owned comics of the visitor. Nothing for guests, and nothing when the API did not clearly say. */
export async function ownShelf(): Promise<Profile | undefined> {
  const visitor = await getVisitor();
  if (typeof visitor !== 'object') {
    return undefined;
  }
  const profile = await profilesApi
    .getShelf(visitor.slug, 'owned', undefined, 2000)
    .catch(() => undefined);
  const isClear =
    typeof profile?.asOf === 'number' &&
    typeof profile.counts?.owned === 'number' &&
    typeof profile.unread === 'number' &&
    Array.isArray(profile.series) &&
    Array.isArray(profile.closest);
  return isClear ? profile : undefined;
}
