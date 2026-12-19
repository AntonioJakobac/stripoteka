import Link from 'next/link';
import { BlankCover } from '@/components/blank-cover';
import { Container } from '@/components/container';
import type { Edition } from '@/services/http/editions';

type Props = { editions: Edition['otherEditions'] };

export function OtherEditions({ editions }: Props) {
  return (
    <Container className="py-12">
      <h2 className="mb-5 font-title text-2xl leading-tight">
        Ista priča, druga izdanja
      </h2>
      <ul className="max-w-2xl">
        {editions.map((other) => (
          <li
            key={other.slug}
            className="flex items-center gap-4 border-t-3 border-ink py-4"
          >
            <div className="w-18 flex-none">
              <BlankCover title={other.title} />
            </div>
            <div className="min-w-0">
              <Link href={`/strip/${other.slug}`} className="font-extrabold">
                {other.title}
              </Link>
              <p>
                {other.publisher.name}
                {other.year !== null && `, ${other.year}.`}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </Container>
  );
}
