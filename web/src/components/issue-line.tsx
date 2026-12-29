import { useTranslations } from 'next-intl';

type Props = { seriesName: string; number: number | null; className?: string };

/** The series and the number, above the title of a comic. */
export function IssueLine({ seriesName, number, className = '' }: Props) {
  const common = useTranslations('Common');

  return (
    <span
      className={`block text-[15px] font-extrabold text-petrol ${className}`}
    >
      {number === null
        ? seriesName
        : common('issue', { series: seriesName, number })}
    </span>
  );
}
