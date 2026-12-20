import type { Metadata } from 'next';
import Link from 'next/link';
import { buttonClass } from '@/components/button-class';
import { MessagePage } from '@/components/message-page';

export const metadata: Metadata = {
  // Next leaves out the title template here, because the layout has a slot.
  title: { absolute: 'Nema te stranice | Stripoteka' },
};

export default function NotFound() {
  return (
    <MessagePage
      title="Nema te stranice"
      text="Adresa je možda pogrešno ukucana ili je stranica uklonjena."
    >
      <Link href="/" className={buttonClass}>
        Idi na početnu
      </Link>
    </MessagePage>
  );
}
