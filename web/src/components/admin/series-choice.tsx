import { useTranslations } from 'next-intl';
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
  const t = useTranslations('EditionForm');
  const fields = useTranslations('RecordFields');
  const common = useTranslations('Common');
  const records = useTranslations('Records');
  const chosen = choices.series.find(
    ({ id }) => String(id) === values['series.id'],
  );

  return (
    <>
      <div className="grid gap-x-5 gap-y-4 sm:grid-cols-[3fr_1fr]">
        <div>
          <SelectField
            {...field('series.id')}
            label={fields('series')}
            required
            placeholder={t('chooseSeries')}
            options={[
              ...choices.series.map(({ id, name, publisher }) => ({
                id,
                name: `${name} (${publisher.name})`,
              })),
              { id: NEW, name: t('newSeriesOption') },
            ]}
          />
          {chosen && (
            <p className="mt-1.5 ml-[22px]">
              {t.rich('chosenPublisher', {
                publisher: chosen.publisher.name,
                b: (text) => <b>{text}</b>,
              })}
            </p>
          )}
        </div>
        {children}
      </div>
      {values['series.id'] === NEW && (
        <fieldset className="flex min-w-0 flex-col gap-4 rounded-row border border-line bg-paper p-5">
          <legend className="sr-only">{records('series.newOne')}</legend>
          <FormField
            {...field('series.name')}
            label={t('newSeriesName')}
            required
            autoComplete="off"
          />
          <FieldRow>
            <SelectField
              {...field('series.publisher.id')}
              label={common('publisher')}
              required
              placeholder={fields('choosePublisher')}
              options={[
                ...choices.publishers,
                { id: NEW, name: t('newPublisherOption') },
              ]}
            />
            {values['series.publisher.id'] === NEW && (
              <FormField
                {...field('series.publisher.name')}
                label={t('newPublisherName')}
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
