import { useSaveRecord } from '@/hooks/queries/use-catalog';
import type { RecordKind } from '@/lib/admin-records';
import { errorTexts } from '@/lib/error-texts';
import { CATALOG_STATUS_CODES } from '@/lib/form-errors';
import type { AdminApi } from '@/services/http/admin';
import { type FormOptions, useForm } from './use-form';

type Options<Data> = Pick<FormOptions<Data>, 'schema' | 'read' | 'related'> & {
  api: AdminApi<Data, unknown, unknown>;
  kind: RecordKind;
  /** Missing for a new record. */
  id?: number;
  texts?: typeof errorTexts;
};

/** A form for one record in the catalog, with texts in place of error codes. After saving it opens the list. */
export function useRecordForm<Data>({
  api,
  kind,
  id,
  texts = errorTexts,
  ...options
}: Options<Data>) {
  const { mutateAsync: save } = useSaveRecord(api, id);
  const { formProps, field, formError, canSend } = useForm({
    ...options,
    statusCodes: CATALOG_STATUS_CODES,
    send: async (form: Data) => {
      await save(form);
      // A new load, so the back button does not open the form with the old data.
      window.location.assign(kind.path);
    },
  });
  const textOf = (code?: string) => code && texts[code];

  return {
    formProps,
    canSend,
    error: textOf(formError),
    field: (name: Parameters<typeof field>[0]) => {
      const props = field(name);
      return { ...props, error: textOf(props.error) };
    },
  };
}
