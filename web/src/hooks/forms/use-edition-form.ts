import {
  type EditionForm,
  editionSchema,
  newEditionSchema,
} from '@stripoteka/schemas';
import { EDITION_RECORDS } from '@/lib/admin-records';
import { editionIn, numberIn } from '@/lib/edition-values';
import { authorTexts, errorTexts } from '@/lib/error-texts';
import type { FormError } from '@/lib/form-errors';
import { openAfterChange } from '@/lib/open-after-change';
import { type AdminEdition, adminEditionsApi } from '@/services/http/admin';
import type { FormValues } from './use-form';
import { useRecordForm } from './use-record-form';

const MAX_NUMBER = 9999;

/** The value of the button that saves and stays on the form. */
export const SAVE_AND_NEXT = 'next';

type Options = {
  /** Missing for a new edition. */
  edition?: AdminEdition;
  initial: FormValues;
  onSavedForNext?: (edition: AdminEdition) => void;
};

/** A choice decides about the whole group: `series.id` about every `series...` field. */
function solves(changed: string, field: string) {
  const group = /^(.+\.)(?:id|kind)$/.exec(changed)?.[1];
  return (
    (!!group && field.startsWith(group)) ||
    // Two publishers may have series with the same name.
    (changed === 'series.publisher.id' && field === 'series.name')
  );
}

/** The current and the new story have their own fields, so that one does not overwrite the other. */
const place = ({ field, code }: FormError, values: FormValues) =>
  code === 'WORK_RATED'
    ? 'work.kind'
    : field?.replace(
        /^work\.(title|year|description)$/,
        `work.${values['work.kind']}.$1`,
      );

export function useEditionForm({ edition, initial, onSavedForNext }: Options) {
  const { field, ...form } = useRecordForm<EditionForm, AdminEdition, string>({
    api: adminEditionsApi,
    kind: EDITION_RECORDS,
    id: edition?.id,
    schema: edition ? editionSchema : newEditionSchema,
    read: (values) => editionIn(values, edition?.work.id),
    initial,
    solves,
    place,
    textsFor: (name) =>
      name.startsWith('authors.') ? authorTexts : errorTexts,
    onSaved: (saved, button) => {
      if (button === SAVE_AND_NEXT && onSavedForNext) {
        onSavedForNext(saved);
      } else {
        openAfterChange(`/strip/${saved.slug}`);
      }
    },
  });
  const { values, canSend } = form;
  const number = numberIn(values.number);

  return {
    ...form,
    canSaveForNext: canSend && number !== null && number < MAX_NUMBER,
    // Fields come and go, so each starts with what was last written in it.
    field: (name: string) => ({ ...field(name), defaultValue: values[name] }),
  };
}

export type EditionFormState = ReturnType<typeof useEditionForm>;
