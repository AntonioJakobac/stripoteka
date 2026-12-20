import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { type AdminApi, adminWorksApi } from '@/services/http/admin';

/** Adds a record, or changes the one with this id. */
export const useSaveRecord = <Form, Item>(
  api: AdminApi<Form, Item, unknown>,
  id?: number,
) =>
  useMutation({
    mutationFn: (form: Form) =>
      id === undefined ? api.create(form) : api.update(id, form),
  });

export const useDeleteRecord = (
  api: AdminApi<never, unknown, unknown>,
  id: number,
) => useMutation({ mutationFn: () => api.remove(id) });

/** Stories to choose from. The old ones stay on the page until the new ones arrive. */
export const useWorks = (search: string) =>
  useQuery({
    queryKey: ['works', search],
    queryFn: () => adminWorksApi.find(search),
    placeholderData: keepPreviousData,
    retry: false,
  });
