'use client';

import { type ComponentProps, useEffect, useRef, useState } from 'react';
import { BlankCover } from './blank-cover';

type Props = Omit<ComponentProps<'img'>, 'ref' | 'onError'> & {
  src: string;
  alt: string;
  /** Written on the blank cover, which stands in when the image does not open. */
  title: string;
};

export function CoverImage({ title, src, alt, className, ...image }: Props) {
  const [broken, setBroken] = useState<string>();
  const ref = useRef<HTMLImageElement>(null);

  // It may have failed before the page was ready to notice it.
  useEffect(() => {
    if (ref.current?.complete && ref.current.naturalWidth === 0) {
      setBroken(src);
    }
  }, [src]);

  if (broken === src) {
    return <BlankCover title={title} />;
  }
  return (
    // `next/image` keeps copies, so a cover would stay after we lose the permission.
    // oxlint-disable-next-line next/no-img-element
    <img
      {...image}
      ref={ref}
      src={src}
      alt={alt}
      data-testid="cover"
      onError={() => setBroken(src)}
      className={`block w-full border-2 border-ink bg-paper ${className}`}
    />
  );
}
