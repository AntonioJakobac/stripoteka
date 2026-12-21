import type { Edition } from '../generated/prisma/client.js';
import { coverFile, type CoverSize } from './cover-sizes.js';
import type { AdminCoverDto, CoverDto } from './covers.dto.js';

/** What a query selects to be able to show a cover. */
export const coverFields = {
  coverName: true,
  coverSource: true,
  coverAllowed: true,
  coverWidth: true,
  coverHeight: true,
} as const;

type CoverFields = Pick<Edition, keyof typeof coverFields>;

/** Splits an edition into the cover that visitors may see and everything else. */
export function withVisibleCover<T extends CoverFields>(edition: T) {
  const {
    coverName,
    coverSource,
    coverAllowed,
    coverWidth,
    coverHeight,
    ...rest
  } = edition;
  // A cover without permission must never leave the server.
  const isVisible =
    coverAllowed &&
    coverName !== null &&
    coverSource !== null &&
    coverWidth !== null &&
    coverHeight !== null;
  const path = (size: CoverSize) => `/covers/${coverFile(coverName!, size)}`;
  const cover: CoverDto | null = isVisible
    ? {
        small: path('small'),
        medium: path('medium'),
        large: path('large'),
        source: coverSource,
        width: coverWidth,
        height: coverHeight,
      }
    : null;
  return { ...rest, cover };
}

export const adminCover = ({
  coverName,
  coverSource,
  coverAllowed,
}: Pick<
  CoverFields,
  'coverName' | 'coverSource' | 'coverAllowed'
>): AdminCoverDto | null =>
  coverName === null
    ? null
    : { name: coverName, source: coverSource ?? '', allowed: coverAllowed };
