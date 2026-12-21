const MAX_BYTES = 10 * 1024 * 1024;
const MIN_HEIGHT = 1000;
const MAX_SIDE = 8000;
const MAX_RATIO = 3;

/** How JPG, PNG and WebP files begin; a dot is any byte. The name of a file can say anything. */
const BEGINNINGS = [/^ffd8ff/, /^89504e470d0a1a0a/, /^52494646.{8}57454250/];

async function hasKnownType(file: File) {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, '0'));
  return BEGINNINGS.some((beginning) => beginning.test(hex.join('')));
}

async function hasRightSize(url: string) {
  const image = new Image();
  image.src = url;
  await image.decode();
  const { naturalWidth: width, naturalHeight: height } = image;
  const long = Math.max(width, height);
  return (
    height >= MIN_HEIGHT &&
    long <= MAX_SIDE &&
    long <= MAX_RATIO * Math.min(width, height)
  );
}

/** The code of what is wrong with a chosen cover. The server checks all of it again. */
export async function imageProblem(file: File, url: string) {
  if (file.size > MAX_BYTES) {
    return 'IMAGE_TOO_BIG';
  }
  try {
    if (!(await hasKnownType(file))) {
      return 'IMAGE_INVALID';
    }
    return (await hasRightSize(url)) ? undefined : 'IMAGE_SIZE';
  } catch {
    return 'IMAGE_INVALID';
  }
}
