import { publisherSchema } from '@stripoteka/schemas';
import { PUBLISHER_RECORDS } from '@/lib/admin-records';
import { adminPublishersApi } from '@/services/http/admin';
import { useRecordForm } from './use-record-form';

export const usePublisherForm = (id?: number) =>
  useRecordForm({
    api: adminPublishersApi,
    kind: PUBLISHER_RECORDS,
    id,
    schema: publisherSchema,
  });
