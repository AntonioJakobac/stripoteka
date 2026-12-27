import type { Metadata } from 'next';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { buttonClass } from '@/components/button-class';
import { MessagePage } from '@/components/message-page';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('NotFound');
  // Next leaves out the title template here, because the layout has a slot.
  return { title: { absolute: `${t('title')} | Stripoteka` } };
}

export default function NotFound() {
  const t = useTranslations('NotFound');

  return (
    <MessagePage title={t('title')} text={t('text')}>
      <Link href="/" className={buttonClass}>
        {t('home')}
      </Link>
    </MessagePage>
  );
}
