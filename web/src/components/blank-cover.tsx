type Props = { title: string; className?: string };

/** Stands in for a cover we have no permission to show. The title is always next to it, so screen readers skip it. */
export function BlankCover({ title, className = '' }: Props) {
  return (
    <div
      aria-hidden
      data-testid="cover"
      className={`@container relative aspect-[5/7] w-full overflow-hidden border border-line bg-sand ${className}`}
    >
      <div className="absolute inset-[6cqw] grid place-items-center border border-field p-[5cqw] text-center">
        <div className="line-clamp-6 text-[12cqw] leading-[1.15] font-extrabold">
          {title}
        </div>
      </div>
    </div>
  );
}
