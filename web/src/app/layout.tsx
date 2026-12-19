import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Stripoteka',
  description:
    'Mesto gde ljubitelji stripa sa Balkana vode svoju kolekciju: šta imaju, šta su pročitali i šta im fali.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="sr-Latn">
      <body className="bg-paper font-sans text-ink">{children}</body>
    </html>
  );
}
