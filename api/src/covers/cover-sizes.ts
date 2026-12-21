export const COVER_WIDTHS = { small: 160, medium: 480, large: 1200 } as const;

export type CoverSize = keyof typeof COVER_WIDTHS;

export const COVER_SIZES = Object.keys(COVER_WIDTHS) as CoverSize[];

/** The three images of a cover, with the width and height of the largest. */
export type CoverImages = {
  width: number;
  height: number;
  files: Record<CoverSize, Buffer>;
};

export const coverFile = (name: string, size: CoverSize) =>
  `${name}-${COVER_WIDTHS[size]}.webp`;
