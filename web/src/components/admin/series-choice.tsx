import type { ReactNode } from 'react';
import { FormField } from '@/components/form-field';
import { SelectField } from '@/components/select-field';
import type { EditionFormState } from '@/hooks/forms/use-edition-form';
import { NEW } from '@/lib/edition-values';
import type { EditionChoices } from './edition-form';
import { FieldRow } from './form-card';

type Props = {
  form: EditionFormState;
  choices: Pick<EditionChoices, 'series' | 'publishers'>;
  /** Stands next to the series. */
  children: ReactNode;
};

export function SeriesChoice({
  form: { field, values },
  choices,
  children,
}: Props) {
  const chosen = choices.series.find(
    ({ id }) => String(id) === values['series.id'],
  );

  return (
    <>
      <div className="grid gap-x-5 gap-y-4 sm:grid-cols-[3fr_1fr]">
        <div>
          <SelectField
            {...field('series.id')}
            label="Serijal"
            required
            placeholder="Izaberi serijal"
            options={[
              ...choices.series.map(({ id, name, publisher }) => ({
                id,
                name: `${name} (${publisher.name})`,
              })),
              { id: NEW, name: '+ Novi serijal…' },
            ]}
          />
          {chosen && (
            <p className="mt-1.5 ml-[22px]">
              Izdavač: <b>{chosen.publisher.name}</b>
            </p>
          )}
        </div>
        {children}
      </div>
      {values['series.id'] === NEW && (
        <fieldset className="flex min-w-0 flex-col gap-4 rounded-row border-3 border-ink bg-paper p-5">
          <legend className="sr-only">Novi serijal</legend>
          <FormField
            {...field('series.name')}
            label="Naziv novog serijala"
            required
            autoComplete="off"
          />
          <FieldRow>
            <SelectField
              {...field('series.publisher.id')}
              label="Izdavač"
              required
              placeholder="Izaberi izdavača"
              options={[
                ...choices.publishers,
                { id: NEW, name: '+ Novi izdavač…' },
              ]}
            />
            {values['series.publisher.id'] === NEW && (
              <FormField
                {...field('series.publisher.name')}
                label="Naziv novog izdavača"
                required
                autoComplete="off"
              />
            )}
          </FieldRow>
        </fieldset>
      )}
    </>
  );
}
