type Props = { title: string; className?: string };

/** Stands in for a cover we have no permission to show. The title is always next to it, so screen readers skip it. */
export function BlankCover({ title, className = '' }: Props) {
  return (
    <div
      aria-hidden
      data-testid="cover"
      className={`@container aspect-[5/7] w-full overflow-hidden border-2 border-ink bg-paper ${className}`}
    >
      <div className="h-[8cqw] border-b-2 border-ink bg-lamp" />
      <div className="line-clamp-6 px-[8cqw] pt-[8cqw] font-title text-[11cqw] leading-[1.15]">
        {title}
      </div>
    </div>
  );
}
