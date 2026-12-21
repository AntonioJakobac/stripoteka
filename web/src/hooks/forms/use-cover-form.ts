import { type CoverForm, coverSchema } from '@stripoteka/schemas';
import { useSaveCover } from '@/hooks/queries/use-catalog';
import { errorTexts } from '@/lib/error-texts';
import { CATALOG_STATUS_CODES } from '@/lib/form-errors';
import type { AdminCover } from '@/services/http/admin';
import { useChosenImage } from './use-chosen-image';
import { useForm } from './use-form';

/** What the rest of the page has to know. `unsaved` is an image that is chosen, but not sent. */
export type CoverStatus = 'saved' | 'unsaved' | 'sending';

type Options = {
  editionId: number;
  /** The saved one. */
  cover: AdminCover | null;
  onStatus: (status: CoverStatus) => void;
  onSaved: (cover: AdminCover) => void;
};

/** Has no text, because it only keeps the button waiting while the file is checked. */
const CHECKING = 'CHECKING';

export function useCoverForm({ editionId, cover, onStatus, onSaved }: Options) {
  const { mutateAsync: save } = useSaveCover(editionId);
  const { image, choose, cancel } = useChosenImage();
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
      onStatus('sending');
      try {
        onSaved(await save({ data, image: chosen }));
      } catch (error) {
        onStatus(image ? 'unsaved' : 'saved');
        throw error;
      }
    },
  });

  const withText = (name: string) => {
    const props = field(name);
    return { ...props, error: props.error && errorTexts[props.error] };
  };
  const imageField = withText('image');

  return {
    ...form,
    image,
    imageError: imageField.error,
    chooseImage: (file: File) => {
      imageField.onValueChange(file.name);
      onStatus('unsaved');
      void choose(file);
    },
    cancelImage: () => {
      imageField.onValueChange('');
      onStatus('saved');
      cancel();
    },
    sourceField: { ...withText('source'), defaultValue: cover?.source },
    permissionField: {
      ...field(permission),
      defaultChecked: values[permission] === 'on',
    },
    error: formError && errorTexts[formError],
  };
}
