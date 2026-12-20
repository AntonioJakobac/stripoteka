import type { Metadata } from 'next';
import { QueryProvider } from '@/components/query-provider';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Stripoteka', template: '%s | Stripoteka' },
  description:
    'Mesto gde ljubitelji stripa sa Balkana vode svoju kolekciju: šta imaju, šta su pročitali i šta im fali.',
};

export default function RootLayout({ children, header }: LayoutProps<'/'>) {
  return (
    <html lang="sr-Latn">
      <body className="flex min-h-dvh flex-col bg-paper font-sans text-[17px] leading-normal wrap-anywhere text-ink">
        <QueryProvider>
          {/* Next leaves the slot out of the page for unknown addresses. */}
          {header ?? <SiteHeader />}
          <main className="flex-1">{children}</main>
          <SiteFooter />
        </QueryProvider>
      </body>
    </html>
  );
}
