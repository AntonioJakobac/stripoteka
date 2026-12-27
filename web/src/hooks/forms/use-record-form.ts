import { useSaveRecord } from '@/hooks/queries/use-catalog';
import { type ErrorPlace, useErrorTexts } from '@/hooks/use-error-texts';
import type { RecordKind } from '@/lib/admin-records';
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
  /** Which fields have their own texts for some errors. */
  placeOf?: (name: string) => ErrorPlace | undefined;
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
  placeOf = () => undefined,
  onSaved = () => openAfterChange(kind.listPath),
  ...options
}: Options<Data, Item, Name>) {
  const { mutateAsync: save } = useSaveRecord(api, id);
  const { textOf } = useErrorTexts();
  const { field, formError, ...form } = useForm<Data, Name>({
    ...options,
    statusCodes: CATALOG_STATUS_CODES,
    send: async (data, button) => onSaved(await save(data), button),
  });

  return {
    ...form,
    error: textOf(formError),
    field: (name: Name) => {
      const props = field(name);
      return { ...props, error: textOf(props.error, placeOf(name)) };
    },
  };
}
