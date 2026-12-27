import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { flushSync } from 'react-dom';
import { whiteButtonClass } from '@/components/button-class';
import { FormField } from '@/components/form-field';
import { PlusIcon } from '@/components/plus-icon';
import { SelectField } from '@/components/select-field';
import type { EditionFormState } from '@/hooks/forms/use-edition-form';
import { useErrorTexts } from '@/hooks/use-error-texts';
import { ROLES } from '@/lib/roles';

type Props = { form: EditionFormState; suggestions: string[] };

const ADD_BUTTON = 'add-author';
const nameOf = (index: number) => `authors.${index}.name`;
const roleOf = (index: number) => `authors.${index}.role`;

export function AuthorRows({ form, suggestions }: Props) {
  const { field, values, removeRow, sending } = form;
  const t = useTranslations('EditionForm');
  const { textOf } = useErrorTexts();
  const roleName = useTranslations('Roles');
  // Each row keeps its key when the rows before it are gone, and with it the text in its inputs.
  const [keys, setKeys] = useState(() => {
    const given = Object.keys(values).filter((name) =>
      /^authors\.\d+\.name$/.test(name),
    );
    return Array.from({ length: Math.max(1, given.length) }, (_, key) => key);
  });
  const tooMany = field('authors').error;

  const add = () => {
    flushSync(() => setKeys([...keys, Math.max(-1, ...keys) + 1]));
    document.getElementById(nameOf(keys.length))?.focus();
  };

  const remove = (index: number) => {
    flushSync(() => {
      removeRow('authors', index);
      setKeys(keys.toSpliced(index, 1));
    });
    // The pressed button is gone, so the focus goes to the row in its place.
    const target =
      keys.length > 1 ? nameOf(Math.min(index, keys.length - 2)) : ADD_BUTTON;
    document.getElementById(target)?.focus();
  };

  return (
    <>
      <datalist id="author-names">
        {suggestions.map((name) => (
          <option key={name}>{name}</option>
        ))}
      </datalist>
      <ol className="flex flex-col gap-4 empty:hidden">
        {keys.map((key, index) => {
          const role = field(roleOf(index));
          const missingRole =
            values[nameOf(index)]?.trim() && !values[roleOf(index)];
          return (
            <li
              key={key}
              className="grid grid-cols-[1fr_auto] items-start gap-x-3 gap-y-2.5 sm:grid-cols-[2fr_minmax(180px,1fr)_auto]"
            >
              <div className="max-sm:col-span-2">
                <FormField
                  {...field(nameOf(index))}
                  label={t('author', { number: index + 1 })}
                  labelHidden
                  autoComplete="off"
                  placeholder={t('authorPlaceholder')}
                  list="author-names"
                />
              </div>
              <SelectField
                {...role}
                error={role.error ?? (missingRole && textOf('ROLE_INVALID'))}
                label={t('role', { number: index + 1 })}
                labelHidden
                placeholder={t('rolePlaceholder')}
                options={ROLES.map((id) => ({ id, name: roleName(id) }))}
              />
              <button
                type="button"
                onClick={() => remove(index)}
                disabled={sending}
                aria-label={t('removeAuthor', { number: index + 1 })}
                className="mt-0.5 grid size-12 cursor-pointer place-items-center rounded-full border border-field bg-white text-red"
              >
                <svg aria-hidden="true" viewBox="0 0 14 14" className="size-4">
                  <path
                    d="M2 2l10 10M12 2L2 12"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </li>
          );
        })}
      </ol>
      <div
        role="alert"
        className="ml-[22px] text-[15px] font-bold text-red empty:hidden"
      >
        {tooMany}
      </div>
      <button
        id={ADD_BUTTON}
        type="button"
        onClick={add}
        disabled={sending}
        className={`${whiteButtonClass} self-start bg-sand!`}
      >
        <PlusIcon />
        {t('addAuthor')}
      </button>
    </>
  );
}
