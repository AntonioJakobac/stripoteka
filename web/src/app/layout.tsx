import type { Metadata } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { QueryProvider } from '@/components/query-provider';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import './globals.css';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Site');
  return {
    title: { default: 'Stripoteka', template: '%s | Stripoteka' },
    description: t('description'),
  };
}

export default function RootLayout({ children, header }: LayoutProps<'/'>) {
  return (
    <html lang="sr-Latn">
      <body className="flex min-h-dvh flex-col bg-paper font-sans text-[17px] leading-normal wrap-anywhere text-ink">
        <NextIntlClientProvider>
          <QueryProvider>
            {/* Next leaves the slot out of the page for unknown addresses. */}
            {header ?? <SiteHeader />}
            <main className="flex-1">{children}</main>
            <SiteFooter />
          </QueryProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
