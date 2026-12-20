import { useSaveRecord } from '@/hooks/queries/use-catalog';
import type { RecordKind } from '@/lib/admin-records';
import { errorTexts } from '@/lib/error-texts';
import { CATALOG_STATUS_CODES } from '@/lib/form-errors';
import { openAfterChange } from '@/lib/open-after-change';
import type { AdminApi } from '@/services/http/admin';
import { type FormOptions, useForm } from './use-form';

type Options<Data, Item, Name extends string> = Omit<
  FormOptions<Data, Name>,
  'send' | 'statusCodes' | 'lateFields'
> & {
  api: AdminApi<Data, Item, unknown>;
  kind: RecordKind;
  /** Missing for a new record. */
  id?: number;
  textsFor?: (name: string) => typeof errorTexts;
  /** What to do after saving, when it is not to open the list. */
  onSaved?: (item: Item, button?: string) => void;
};

/** A form for one record in the catalog, with texts in place of error codes. */
export function useRecordForm<
  Data,
  Item,
  Name extends string = keyof Data & string,
>({
  api,
  kind,
  id,
  textsFor = () => errorTexts,
  onSaved = () => openAfterChange(kind.listPath),
  ...options
}: Options<Data, Item, Name>) {
  const { mutateAsync: save } = useSaveRecord(api, id);
  const { field, formError, ...form } = useForm<Data, Name>({
    ...options,
    statusCodes: CATALOG_STATUS_CODES,
    send: async (data, button) => onSaved(await save(data), button),
  });

  return {
    ...form,
    error: formError && errorTexts[formError],
    field: (name: Name) => {
      const props = field(name);
      return { ...props, error: props.error && textsFor(name)[props.error] };
    },
  };
}
