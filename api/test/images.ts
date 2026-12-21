import sharp from 'sharp';

type Size = { width?: number; height?: number; color?: string };

/** An image of one color, so tests need no real covers. */
export const picture = ({
  width = 700,
  height = 1000,
  color = '#cf3321',
}: Size = {}) =>
  sharp({ create: { width, height, channels: 3, background: color } });

export const jpeg = (size?: Size) => picture(size).jpeg().toBuffer();
