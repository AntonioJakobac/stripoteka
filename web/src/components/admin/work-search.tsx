import { useState } from 'react';
import { describedBy, fieldClass, FieldFrame } from '@/components/field-frame';
import type { EditionFormState } from '@/hooks/forms/use-edition-form';
import { useWorks } from '@/hooks/queries/use-catalog';
import { useDebounced } from '@/hooks/use-debounced';
import { useErrorTexts } from '@/hooks/use-error-texts';
import { CATALOG_STATUS_CODES, formErrorsFrom } from '@/lib/form-errors';
import type { AdminWork } from '@/services/http/admin';

type Props = {
  form: EditionFormState;
  chosen?: AdminWork;
  onChoose: (work: AdminWork) => void;
};

const TEXTS = { name: 'work-search', label: 'Traži delo' };

const titleOf = ({ title, year }: AdminWork) =>
  year === null ? title : `${title}, ${year}.`;

const editionsOf = ({ editions }: AdminWork) =>
  editions
    .map(({ seriesName, number, title }) =>
      number === null
        ? `${seriesName}, ${title}`
        : `${seriesName}, broj ${number}`,
    )
    .join('; ');

export function WorkSearch({ form, chosen, onChoose }: Props) {
  const { field, values } = form;
  const { isKnown, textOf } = useErrorTexts();
  const { name, error, readOnly, onValueChange } = field('work.id');
  const [search, setSearch] = useState('');
  const { data: found, error: failure } = useWorks(useDebounced(search.trim()));
  // The chosen story stays on the page when a new search does not find it.
  const works = [
    ...(chosen && !found?.some(({ id }) => id === chosen.id) ? [chosen] : []),
    ...(found ?? []),
  ];
  const notChosen = search !== '' && !values[name] && textOf('WORK_REQUIRED');

  return (
    <>
      <FieldFrame {...TEXTS}>
        <input
          {...describedBy(TEXTS)}
          type="search"
          autoComplete="off"
          placeholder="Naslov dela, izdanja ili serijal"
          readOnly={readOnly}
          onChange={(event) => setSearch(event.target.value)}
          onKeyDown={(event) => {
            // Enter searches in every other search field, so here it must not save the comic.
            if (event.key === 'Enter') {
              event.preventDefault();
            }
          }}
          className={`${fieldClass} h-13 rounded-control px-[22px]`}
        />
      </FieldFrame>
      <fieldset className="flex min-w-0 flex-col gap-2.5">
        <legend className="sr-only">Pronađena dela</legend>
        {works.map((work) => (
          <label
            key={work.id}
            className="flex cursor-pointer items-center gap-3.5 rounded-row border border-line bg-paper px-4 py-2.5 leading-snug outline-offset-2 outline-petrol focus-within:outline-3 has-checked:border-petrol has-checked:bg-petrol has-checked:text-white"
          >
            <input
              type="radio"
              name={name}
              value={work.id}
              defaultChecked={String(work.id) === values[name]}
              disabled={readOnly}
              onChange={() => {
                onValueChange(String(work.id));
                onChoose(work);
              }}
              className="size-5 flex-none accent-white"
            />
            <span className="min-w-0 font-extrabold">
              {titleOf(work)}
              <span className="block font-normal">{editionsOf(work)}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <div aria-live="polite" className="ml-[22px] empty:hidden">
        {found?.length === 0 && (
          <p>Nema takvog dela. Ako ga još nismo uneli, izaberi „Novo delo“.</p>
        )}
        {(failure || error || notChosen) && (
          <p className="text-[15px] font-bold text-red">
            {failure
              ? textOf(
                  formErrorsFrom(
                    failure,
                    isKnown,
                    () => false,
                    CATALOG_STATUS_CODES,
                  )[0].code,
                  'action',
                )
              : (error ?? notChosen)}
          </p>
        )}
      </div>
    </>
  );
}
