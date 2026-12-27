import { type CoverForm, coverSchema } from '@stripoteka/schemas';
import { useSaveCover } from '@/hooks/queries/use-catalog';
import { useErrorTexts } from '@/hooks/use-error-texts';
import { CATALOG_STATUS_CODES } from '@/lib/form-errors';
import type { AdminCover } from '@/services/http/admin';
import { useChosenImage } from './use-chosen-image';
import { useForm } from './use-form';

type Options = {
  editionId: number;
  /** The saved one. */
  cover: AdminCover | null;
  onSaved: (cover: AdminCover) => void;
};

/** Has no text, because it only keeps the button waiting while the file is checked. */
const CHECKING = 'CHECKING';

export function useCoverForm({ editionId, cover, onSaved }: Options) {
  const { mutateAsync: save } = useSaveCover(editionId);
  const { image, choose } = useChosenImage();
  const { textOf } = useErrorTexts();
  // A permission is for one image, so every image has a checkbox of its own.
  const permission = image ? `allowed.${image.id}` : 'allowed';

  const imageCode = () => {
    if (!image) {
      return cover ? undefined : 'IMAGE_REQUIRED';
    }
    return image.checked ? image.problem : CHECKING;
  };

  const { field, formError, values, ...form } = useForm<CoverForm, string>({
    schema: {
      safeParse(text) {
        const result = coverSchema.safeParse(text);
        const code = imageCode();
        if (!code) {
          return result;
        }
        const issues = result.success ? [] : result.error.issues;
        return {
          success: false,
          error: { issues: [{ path: ['image'], message: code }, ...issues] },
        };
      },
    },
    read: (text) => ({
      source: text.source ?? '',
      allowed: text[permission] ? 'true' : 'false',
      name: cover?.name,
    }),
    initial: cover
      ? { source: cover.source, allowed: cover.allowed ? 'on' : '' }
      : {},
    statusCodes: CATALOG_STATUS_CODES,
    send: async (data) => {
      const chosen = image?.file ?? cover?.name;
      if (!chosen) {
        return;
      }
      onSaved(await save({ data, image: chosen }));
    },
  });

  const withText = (name: string) => {
    const props = field(name);
    return { ...props, error: textOf(props.error) };
  };
  const imageField = withText('image');

  return {
    ...form,
    image,
    isChanged:
      !!image ||
      (values.source ?? '').trim() !== (cover?.source ?? '') ||
      !!values[permission] !== !!cover?.allowed,
    imageError: imageField.error,
    chooseImage: (file: File) => {
      imageField.onValueChange(file.name);
      void choose(file);
    },
    sourceField: { ...withText('source'), defaultValue: cover?.source },
    permissionField: {
      ...field(permission),
      defaultChecked: values[permission] === 'on',
    },
    error: textOf(formError),
  };
}
