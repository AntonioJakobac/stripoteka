import sharp from 'sharp';
import { jpeg, picture } from '../../test/images.js';
import { coverImages } from './cover-image.js';

const refusal = (code: string) => ({
  response: { errors: [{ field: 'image', code }] },
});

/** The color of the first pixel. */
const firstPixel = async (image: Buffer) =>
  [...(await sharp(image).removeAlpha().raw().toBuffer())].slice(0, 3);

const isNear = (color: number[], wanted: number[]) =>
  color.every((value, index) => Math.abs(value - wanted[index]) < 8);

describe('coverImages', () => {
  it('rule 8: makes three WebP images of the same shape', async () => {
    const file = await jpeg({ width: 1600, height: 2400 });

    const { files, width, height } = await coverImages(file);

    expect({ width, height }).toEqual({ width: 1200, height: 1800 });
    expect(await sharp(files.small).metadata()).toMatchObject({
      format: 'webp',
      width: 160,
      height: 240,
    });
    expect(await sharp(files.medium).metadata()).toMatchObject({
      format: 'webp',
      width: 480,
      height: 720,
    });
    expect(await sharp(files.large).metadata()).toMatchObject({
      format: 'webp',
      width: 1200,
      height: 1800,
    });
  });

  it('rule 8: never makes an image wider than the original', async () => {
    const { files, width } = await coverImages(
      await jpeg({ width: 400, height: 1000 }),
    );

    expect(width).toBe(400);
    expect((await sharp(files.medium).metadata()).width).toBe(400);
    expect((await sharp(files.small).metadata()).width).toBe(160);
  });

  it.each(['jpeg', 'png', 'webp'] as const)(
    'rule 3: takes %s',
    async (type) => {
      const file = await picture().toFormat(type).toBuffer();

      await expect(coverImages(file)).resolves.toMatchObject({ width: 700 });
    },
  );

  it.each(['gif', 'tiff', 'avif'] as const)(
    'rule 3: refuses %s',
    async (type) => {
      const file = await picture().toFormat(type).toBuffer();

      await expect(coverImages(file)).rejects.toMatchObject(
        refusal('IMAGE_INVALID'),
      );
    },
  );

  it.each([
    ['text', Buffer.from('not an image')],
    ['nothing', Buffer.alloc(0)],
    [
      'SVG',
      Buffer.from(
        '<svg xmlns="http://www.w3.org/2000/svg" width="700" height="1000"/>',
      ),
    ],
  ])('rule 3: refuses %s', async (_, file) => {
    await expect(coverImages(file)).rejects.toMatchObject(
      refusal('IMAGE_INVALID'),
    );
  });

  it.each(['jpeg', 'png', 'webp'] as const)(
    'rule 3: refuses half of a %s',
    async (type) => {
      const noise = { type: 'gaussian', mean: 128, sigma: 30 } as const;
      const file = await sharp({
        create: {
          width: 700,
          height: 1000,
          channels: 3,
          background: '#fff',
          noise,
        },
      })
        .toFormat(type)
        .toBuffer();

      await expect(
        coverImages(file.subarray(0, file.length / 2)),
      ).rejects.toMatchObject(refusal('IMAGE_INVALID'));
    },
  );

  it.each([
    [700, 999],
    [333, 1000],
    [3001, 1000],
    [8001, 3000],
    [3000, 8001],
  ])('rule 3: refuses %i x %i', async (width, height) => {
    await expect(
      coverImages(await jpeg({ width, height })),
    ).rejects.toMatchObject(refusal('IMAGE_SIZE'));
  });

  it.each([
    [334, 1000],
    [3000, 1000],
    [2667, 8000],
  ])('rule 3: takes %i x %i', async (width, height) => {
    await expect(
      coverImages(await jpeg({ width, height })),
    ).resolves.toBeDefined();
  });

  it('rules 3 and 9: turns a photo first and measures it after', async () => {
    // Orientation 6: the phone was held upright, but the image is saved on its side.
    const lying = await picture({ width: 1000, height: 700 })
      .withMetadata({ orientation: 6 })
      .jpeg()
      .toBuffer();

    const { width, height } = await coverImages(lying);

    expect({ width, height }).toEqual({ width: 700, height: 1000 });
  });

  it('rule 9: removes hidden data', async () => {
    const file = await picture()
      .withExif({ IFD0: { Artist: 'Vesna Murat' } })
      .jpeg()
      .toBuffer();
    expect((await sharp(file).metadata()).exif).toBeDefined();

    const { files } = await coverImages(file);

    for (const image of Object.values(files)) {
      expect((await sharp(image).metadata()).exif).toBeUndefined();
    }
  });

  it('rule 9: shows see-through parts as white', async () => {
    const file = await sharp({
      create: {
        width: 700,
        height: 1000,
        channels: 4,
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      },
    })
      .png()
      .toBuffer();

    const { files } = await coverImages(file);

    expect(isNear(await firstPixel(files.small), [255, 255, 255])).toBe(true);
  });

  it('rule 9: keeps the first frame of an animation', async () => {
    const frames = await Promise.all(
      ['#ff0000', '#0000ff'].map((color) =>
        picture({ color }).png().toBuffer(),
      ),
    );
    const file = await sharp(frames, { join: { animated: true } })
      .webp()
      .toBuffer();
    expect((await sharp(file).metadata()).pages).toBe(2);

    const { files, height } = await coverImages(file);

    expect(height).toBe(1000);
    expect(isNear(await firstPixel(files.small), [255, 0, 0])).toBe(true);
  });

  it('rule 10: a broken image does not stop the ones after it', async () => {
    const file = await jpeg();

    const [broken, good] = await Promise.allSettled([
      coverImages(Buffer.from('broken')),
      coverImages(file),
    ]);

    expect(broken.status).toBe('rejected');
    expect(good.status).toBe('fulfilled');
  });
});
