import type { CoverForm } from '@stripoteka/schemas';
import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import {
  type AdminApi,
  adminCoversApi,
  adminImportApi,
  adminWorksApi,
} from '@/services/http/admin';

/** Adds a record, or changes the one with this id. */
export const useSaveRecord = <Form, Item>(
  api: AdminApi<Form, Item, unknown>,
  id?: number,
) =>
  useMutation({
    mutationFn: (form: Form) =>
      id === undefined ? api.create(form) : api.update(id, form),
  });

export const useSaveCover = (editionId: number) =>
  useMutation({
    mutationFn: ({ data, image }: { data: CoverForm; image: File | string }) =>
      adminCoversApi.save(editionId, data, image),
  });

export const useDeleteRecord = (
  api: Pick<AdminApi<never, unknown, unknown>, 'remove'>,
  id: number,
) => useMutation({ mutationFn: () => api.remove(id) });

export const usePreviewImport = () =>
  useMutation({ mutationFn: (file: File) => adminImportApi.preview(file) });

export const useSaveImport = () =>
  useMutation({
    mutationFn: ({ file, fingerprint }: { file: File; fingerprint: string }) =>
      adminImportApi.save(file, fingerprint),
  });

/** Stories to choose from. The old ones stay on the page until the new ones arrive. */
export const useWorks = (search: string) =>
  useQuery({
    queryKey: ['works', search],
    queryFn: () => adminWorksApi.find(search),
    placeholderData: keepPreviousData,
    retry: false,
  });
