import type { ReactNode } from 'react';
import { Container } from './container';

type Props = { title: string; text: string; children: ReactNode };

export function MessagePage({ title, text, children }: Props) {
  return (
    <Container className="py-20">
      <h1 className="font-extrabold text-[clamp(32px,4.2vw,52px)] leading-[1.08]">
        {title}
      </h1>
      <p className="mt-4 mb-8 max-w-[60ch] text-lg">{text}</p>
      {children}
    </Container>
  );
}
