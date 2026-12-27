import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { FormField } from '@/components/form-field';
import { TextAreaField } from '@/components/text-area-field';
import type { EditionFormState } from '@/hooks/forms/use-edition-form';
import type { AdminEdition, AdminWork } from '@/services/http/admin';
import { WorkSearch } from './work-search';

type Props = {
  form: EditionFormState;
  /** The story of an edition that is being changed. */
  current?: AdminEdition['work'];
};

const KINDS = ['current', 'new', 'existing'] as const;

export function WorkChoice({ form, current }: Props) {
  const t = useTranslations('WorkChoice');
  const { field, values } = form;
  // Here and not in the search, which leaves the page when another kind is chosen.
  const [chosen, setChosen] = useState<AdminWork>();
  const kind = values['work.kind'];
  const { name, error, readOnly, onValueChange } = field('work.kind');
  const isCurrent = kind === 'current';

  return (
    <>
      <div className="flex flex-wrap gap-3">
        {KINDS.filter((item) => current || item !== 'current').map((item) => (
          <label
            key={item}
            className="inline-flex min-h-12 cursor-pointer items-center gap-2.5 rounded-control border border-field bg-white pr-5 pl-3.5 font-extrabold outline-offset-2 outline-petrol focus-within:outline-3 has-checked:border-petrol has-checked:bg-petrol has-checked:text-white"
          >
            <input
              type="radio"
              name={name}
              value={item}
              defaultChecked={item === kind}
              disabled={readOnly}
              onChange={() => onValueChange(item)}
              className="size-5 flex-none accent-white"
            />
            {t(item)}
          </label>
        ))}
      </div>
      <div
        role="alert"
        className="ml-[22px] text-[15px] font-bold text-red empty:hidden"
      >
        {error}
      </div>
      {isCurrent && current && current.editionCount > 1 && (
        <p className="rounded-row border border-line bg-sand px-5 py-3">
          {t.rich('sharedBy', {
            count: current.editionCount,
            b: (text) => <b>{text}</b>,
          })}
        </p>
      )}
      {kind === 'existing' ? (
        <WorkSearch form={form} chosen={chosen} onChoose={setChosen} />
      ) : (
        // A key, because the two kinds have different texts in the same places.
        <div key={kind} className="flex flex-col gap-4">
          <div className="grid gap-x-5 gap-y-4 sm:grid-cols-[2fr_1fr]">
            <FormField
              {...field(`work.${kind}.title`)}
              label={t('originalTitle')}
              required={isCurrent}
              autoComplete="off"
              hint={isCurrent ? undefined : t('originalTitleHint')}
            />
            <FormField
              {...field(`work.${kind}.year`)}
              label={t('year')}
              autoComplete="off"
              inputMode="numeric"
            />
          </div>
          <TextAreaField
            {...field(`work.${kind}.description`)}
            label={t('description')}
            rows={4}
          />
        </div>
      )}
    </>
  );
}
