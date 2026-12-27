import { authorSchema } from '@stripoteka/schemas';
import { AUTHOR_RECORDS } from '@/lib/admin-records';
import { adminAuthorsApi } from '@/services/http/admin';
import { useRecordForm } from './use-record-form';

export const useAuthorForm = (id?: number) =>
  useRecordForm({
    api: adminAuthorsApi,
    kind: AUTHOR_RECORDS,
    id,
    schema: authorSchema,
    placeOf: () => 'author',
  });
