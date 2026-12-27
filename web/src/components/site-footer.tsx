import { useTranslations } from 'next-intl';
import { Container } from './container';

export function SiteFooter() {
  const t = useTranslations('Site');

  return (
    <footer className="bg-petrol-dark py-8 text-base text-white">
      <Container className="flex flex-wrap items-center gap-x-10 gap-y-4">
        <span className="font-logo text-[22px]">Stripoteka</span>
        <p className="max-w-[60ch] flex-[1_1_320px]">{t('footer')}</p>
      </Container>
    </footer>
  );
}
