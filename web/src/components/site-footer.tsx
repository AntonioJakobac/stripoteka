import { Container } from './container';

export function SiteFooter() {
  return (
    <footer className="bg-ink py-8 text-base text-paper">
      <Container className="flex flex-wrap items-center gap-x-10 gap-y-4">
        <span className="font-title text-[22px] text-lamp">Stripoteka</span>
        <p className="max-w-[60ch] flex-[1_1_320px]">
          Sajt je u izradi. Svi stripovi, izdavači i autori na njemu su za sada
          izmišljeni.
        </p>
      </Container>
    </footer>
  );
}
