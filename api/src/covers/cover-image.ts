import { HttpStatus } from '@nestjs/common';
import sharp from 'sharp';
import { apiError } from '../common/api-error.js';
import { COVER_WIDTHS, type CoverImages } from './cover-sizes.js';

const MIN_HEIGHT = 1000;
const MAX_SIDE = 8000;
const MAX_RATIO = 3;

// Only these are ever opened. The library knows many more formats, such as SVG and PDF.
sharp.block({ operation: ['VipsForeignLoad'] });
sharp.unblock({
  operation: [
    'VipsForeignLoadJpeg',
    'VipsForeignLoadPng',
    'VipsForeignLoadWebp',
  ],
});

const refused = (code: 'IMAGE_INVALID' | 'IMAGE_SIZE') =>
  apiError(HttpStatus.BAD_REQUEST, [{ field: 'image', code }]);

const orInvalid = async <T>(work: () => Promise<T>) => {
  try {
    return await work();
  } catch {
    throw refused('IMAGE_INVALID');
  }
};

/** Reads only the beginning of the file, so a huge image is refused before it takes memory. */
async function assertSize(file: Buffer) {
  const { autoOrient } = await orInvalid(() =>
    sharp(file, { limitInputPixels: false }).metadata(),
  );
  const { width, height } = autoOrient;
  const long = Math.max(width, height);
  if (
    height < MIN_HEIGHT ||
    long > MAX_SIDE ||
    long > MAX_RATIO * Math.min(width, height)
  ) {
    throw refused('IMAGE_SIZE');
  }
}

async function makeImages(file: Buffer): Promise<CoverImages> {
  await assertSize(file);
  const make = (width: number) =>
    // Small mistakes in a file are common and harmless, a part that is missing is not.
    orInvalid(() =>
      sharp(file, { failOn: 'error', autoOrient: true })
        .resize({ width, withoutEnlargement: true })
        .flatten({ background: '#fff' })
        .webp()
        .toBuffer({ resolveWithObject: true }),
    );
  const large = await make(COVER_WIDTHS.large);
  const medium = await make(COVER_WIDTHS.medium);
  const small = await make(COVER_WIDTHS.small);
  return {
    width: large.info.width,
    height: large.info.height,
    files: { small: small.data, medium: medium.data, large: large.data },
  };
}

let last: Promise<unknown> = Promise.resolve();

/** One image at a time, because an open one can take hundreds of megabytes. */
export function coverImages(file: Buffer): Promise<CoverImages> {
  const images = last.then(() => makeImages(file));
  last = images.catch(() => undefined);
  return images;
}
