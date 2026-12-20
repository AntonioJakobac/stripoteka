import { useMutation } from '@tanstack/react-query';
import type { AdminApi } from '@/services/http/admin';

/** Adds a record, or changes the one with this id. */
export const useSaveRecord = <Form>(
  api: AdminApi<Form, unknown, unknown>,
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
