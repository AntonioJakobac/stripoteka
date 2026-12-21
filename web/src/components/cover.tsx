import type { Cover as CoverData } from '@/services/http/editions';
import { BlankCover } from './blank-cover';
import { CoverImage } from './cover-image';

type Props = {
  /** Missing when there is no image, or no permission to show it. */
  cover: CoverData | null;
  title: string;
  /** Empty when the title stands next to the cover. */
  alt: string;
  /** How wide the cover is on the page, so the browser can choose the right file. */
  sizes: string;
  /** Cuts the image to the same shape as every other cover. */
  cropped?: boolean;
  frameClass?: string;
  withSource?: boolean;
};

export function Cover({
  cover,
  title,
  alt,
  sizes,
  cropped = false,
  frameClass,
  withSource = false,
}: Props) {
  if (!cover) {
    return <BlankCover title={title} className={frameClass} />;
  }
  const { small, medium, large, width, height } = cover;

  return (
    <CoverImage
      title={title}
      frameClass={frameClass}
      source={withSource ? cover.source : undefined}
      alt={alt}
      src={`/api${medium}`}
      srcSet={`/api${small} 160w, /api${medium} ${Math.min(480, width)}w, /api${large} ${width}w`}
      sizes={sizes}
      width={width}
      height={height}
      className={cropped ? 'aspect-[5/7] object-cover' : 'h-auto'}
    />
  );
}
