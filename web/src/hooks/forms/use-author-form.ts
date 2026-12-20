import { type AuthorForm, authorSchema } from '@stripoteka/schemas';
import { AUTHOR_RECORDS } from '@/lib/admin-records';
import { errorTexts } from '@/lib/error-texts';
import { adminAuthorsApi } from '@/services/http/admin';
import { useRecordForm } from './use-record-form';

export const useAuthorForm = (id?: number) =>
  useRecordForm<AuthorForm>({
    api: adminAuthorsApi,
    kind: AUTHOR_RECORDS,
    id,
    schema: authorSchema,
    texts: { ...errorTexts, NAME_LENGTH: 'Ime ima od 1 do 100 znakova.' },
  });
