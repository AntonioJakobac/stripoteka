import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { whiteButtonClass } from '@/components/button-class';
import { CheckboxField } from '@/components/checkbox-field';
import { ConfirmedRemoval } from '@/components/confirmed-removal';
import { CoverImage } from '@/components/cover-image';
import { FormAlert } from '@/components/form-alert';
import { FormField } from '@/components/form-field';
import { SubmitButton } from '@/components/submit-button';
import { useCoverForm } from '@/hooks/forms/use-cover-form';
import { useReady } from '@/hooks/use-ready';
import {
  type AdminCover,
  type AdminEdition,
  adminCoversApi,
} from '@/services/http/admin';
import { ImagePicker } from './image-picker';

/** What the rest of the page has to know. `unsaved` is anything changed, but not sent. */
export type CoverStatus = 'saved' | 'unsaved' | 'sending';

type Props = {
  edition: AdminEdition;
  /** The saved one, which may be newer than the one in `edition`. */
  cover: AdminCover | null;
  /** While the comic itself is being saved or deleted. */
  locked: boolean;
  onStatus: (status: CoverStatus) => void;
  onSaved: (cover: AdminCover | null) => void;
  onCancel: () => void;
};

export function CoverForm({
  edition: { id, title },
  cover,
  locked,
  onStatus,
  onSaved,
  onCancel,
}: Props) {
  const t = useTranslations('CoverForm');
  const ready = useReady();
  const form = useCoverForm({ editionId: id, cover, onSaved });
  const { image, isChanged, sending } = form;
  const [removing, setRemoving] = useState(false);
  const isBusy = locked || sending || removing;
  const unsent = isChanged ? 'unsaved' : 'saved';
  const status = sending || removing ? 'sending' : unsent;

  useEffect(() => onStatus(status), [onStatus, status]);

  const chosen = image?.checked && !image.problem ? image : undefined;
  const src =
    chosen?.url ?? (!image && cover && adminCoversApi.imagePath(id, cover));

  return (
    <form
      {...form.formProps}
      method="post"
      autoComplete="off"
      className="grid gap-x-8 gap-y-6 sm:grid-cols-[minmax(0,240px)_minmax(0,1fr)]"
    >
      <ImagePicker
        error={form.imageError}
        locked={!ready || isBusy}
        onChoose={form.chooseImage}
      >
        {src && (
          <CoverImage
            src={src}
            title={title}
            alt={chosen ? t('chosenAlt') : t('savedAlt')}
            className="h-auto"
          />
        )}
      </ImagePicker>
      <div className="flex min-w-0 flex-col gap-4">
        {image && <b className="min-w-0 wrap-anywhere">{image.file.name}</b>}
        {!image && cover && !cover.allowed && (
          <p className="font-bold">{t('hidden')}</p>
        )}
        <FormField
          {...form.sourceField}
          readOnly={isBusy}
          label={t('source')}
          required
          autoComplete="off"
          hint={t('sourceHint')}
        />
        <CheckboxField
          key={form.permissionField.name}
          {...form.permissionField}
          readOnly={isBusy}
          label={t('allowed')}
        />
        <FormAlert>{form.error}</FormAlert>
        <div className="flex flex-wrap items-center gap-4">
          <SubmitButton canSend={form.canSend && !isBusy}>
            {t('save')}
          </SubmitButton>
          {isChanged && (
            <button
              type="button"
              onClick={onCancel}
              disabled={isBusy}
              className={whiteButtonClass}
            >
              {t('undo')}
            </button>
          )}
          <output className="font-bold">
            {sending && image && t('sending')}
          </output>
        </div>
        {cover && !image && (
          <ConfirmedRemoval
            api={adminCoversApi}
            id={id}
            label={t('remove')}
            question={t('removeQuestion')}
            yes={t('removeYes')}
            no={t('removeNo')}
            locked={locked || sending}
            onRemoving={setRemoving}
            onRemoved={() => onSaved(null)}
          />
        )}
      </div>
    </form>
  );
}
