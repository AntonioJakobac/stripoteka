import { whiteButtonClass } from '@/components/button-class';
import { CheckboxField } from '@/components/checkbox-field';
import { CoverImage } from '@/components/cover-image';
import { FormAlert } from '@/components/form-alert';
import { FormField } from '@/components/form-field';
import { SubmitButton } from '@/components/submit-button';
import { type CoverStatus, useCoverForm } from '@/hooks/forms/use-cover-form';
import { useReady } from '@/hooks/use-ready';
import {
  type AdminCover,
  type AdminEdition,
  adminCoversApi,
} from '@/services/http/admin';
import { ConfirmedRemoval } from './confirmed-removal';
import { ImagePicker } from './image-picker';

type Props = {
  edition: AdminEdition;
  /** The saved one, which may be newer than the one in `edition`. */
  cover: AdminCover | null;
  status: CoverStatus;
  onStatus: (status: CoverStatus) => void;
  onSaved: (cover: AdminCover | null) => void;
};

export function CoverForm({
  edition: { id, title },
  cover,
  status,
  onStatus,
  onSaved,
}: Props) {
  const ready = useReady();
  const form = useCoverForm({ editionId: id, cover, onStatus, onSaved });
  const { image, sending } = form;
  const isBusy = status === 'sending';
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
            alt={chosen ? 'Izabrana slika' : 'Sačuvana korica'}
            className="h-auto"
          />
        )}
      </ImagePicker>
      <div className="flex min-w-0 flex-col gap-4">
        {image && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <b className="min-w-0 wrap-anywhere">{image.file.name}</b>
            <button
              type="button"
              onClick={({ currentTarget }) => {
                // This button disappears, so the focus has to go somewhere.
                currentTarget.form
                  ?.querySelector<HTMLInputElement>('[name=image]')
                  ?.focus();
                form.cancelImage();
              }}
              disabled={isBusy}
              className={whiteButtonClass}
            >
              Poništi izbor
            </button>
          </div>
        )}
        {!image && cover && !cover.allowed && (
          <p className="font-bold">
            Posetioci ne vide ovu koricu, jer nema dozvole.
          </p>
        )}
        <FormField
          {...form.sourceField}
          label="Izvor"
          required
          autoComplete="off"
          hint="Izdavač, ili ko je dao sliku. Piše ispod korice."
        />
        <CheckboxField
          key={form.permissionField.name}
          {...form.permissionField}
          label="Izdavač je dao dozvolu da koristimo sliku"
        />
        <FormAlert>{form.error}</FormAlert>
        <div className="flex flex-wrap items-center gap-4">
          <SubmitButton canSend={form.canSend && !isBusy}>
            Sačuvaj koricu
          </SubmitButton>
          <output className="font-bold">
            {sending && image && 'Šaljem sliku…'}
          </output>
        </div>
        {cover && !image && (
          <ConfirmedRemoval
            api={adminCoversApi}
            id={id}
            label="Ukloni koricu"
            question="Ukloniti koricu?"
            yes="Da, ukloni"
            no="Ne uklanjaj"
            locked={sending}
            onRemoving={(removing) => onStatus(removing ? 'sending' : 'saved')}
            onRemoved={() => onSaved(null)}
          />
        )}
      </div>
    </form>
  );
}
