import type { ReactNode } from 'react';
import { Container } from '@/components/container';

type Props = { title: string; children: ReactNode };

export function ListPage({ title, children }: Props) {
  return (
    <Container className="pt-9 pb-16">
      <h1 className="mb-6 font-title text-[clamp(32px,4.2vw,52px)] leading-[1.08]">
        {title}
      </h1>
      {children}
    </Container>
  );
}
