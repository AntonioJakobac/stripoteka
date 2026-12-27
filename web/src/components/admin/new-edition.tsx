'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { EMPTY_VALUES, valuesAfter } from '@/lib/edition-values';
import type { AdminEdition } from '@/services/http/admin';
import { type EditionChoices, EditionForm } from './edition-form';

const inAlphabet = (a: string, b: string) => a.localeCompare(b, 'sr-Latn');

type Named = { id: number; name: string };

/** Adds what the last comic brought to the catalog, in the order of our alphabet. */
const withNew = <Item extends Named>(items: Item[], item: Item) =>
  items.some(({ id }) => id === item.id)
    ? items
    : [...items, item].toSorted((a, b) => inAlphabet(a.name, b.name));

const choicesAfter = (
  { series, publishers, authors }: EditionChoices,
  saved: AdminEdition,
): EditionChoices => ({
  series: withNew(series, saved.series),
  publishers: withNew(publishers, saved.series.publisher),
  authors: [
    ...new Set([...authors, ...saved.authors.map(({ name }) => name)]),
  ].toSorted(inAlphabet),
});

/** The form for a new comic. It starts again for every next issue. */
export function NewEdition(props: { choices: EditionChoices }) {
  const t = useTranslations('EditionForm');
  const [choices, setChoices] = useState(props.choices);
  const [initial, setInitial] = useState(EMPTY_VALUES);
  const [round, setRound] = useState(0);
  const [message, setMessage] = useState('');

  const startNext = (saved: AdminEdition) => {
    const next = valuesAfter(saved);
    setChoices(choicesAfter(choices, saved));
    setInitial(next);
    setRound(round + 1);
    setMessage(t('savedNext', { number: Number(next.number) }));
  };

  return (
    <>
      <EditionForm
        key={round}
        initial={initial}
        choices={choices}
        onSavedForNext={startNext}
        onEdit={() => setMessage('')}
        focusOnTitle={round > 0}
      />
      <output className="mt-4 block font-extrabold text-petrol empty:hidden">
        {message}
      </output>
    </>
  );
}
