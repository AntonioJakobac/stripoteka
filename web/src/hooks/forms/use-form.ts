import { type FormEvent, useEffect, useRef, useState } from 'react';
import { useReady } from '@/hooks/use-ready';
import { BROKEN, errorTexts } from '@/lib/error-texts';
import { ApiError } from '@/services/http/api-base';

type FormError = { field?: string; code: string };

type Schema<Data> = {
  safeParse(values: unknown):
    | { success: true; data: Data }
    | {
        success: false;
        error: { issues: { path: PropertyKey[]; message: string }[] };
      };
};

type Options<Data> = {
  schema: Schema<Data>;
  /** Sends the form and opens the next page. The form stays locked after it succeeds. */
  send: (data: Data) => Promise<void>;
  /** Fields whose error waits until the visitor leaves them. */
  lateFields?: (keyof Data & string)[];
};

function serverErrorsFrom(
  error: unknown,
  form: HTMLFormElement | null,
): FormError[] {
  const errors = error instanceof ApiError ? error.errors : undefined;
  const understood =
    Array.isArray(errors) &&
    errors.length > 0 &&
    errors.every(
      (item: Partial<FormError> | null) =>
        typeof item?.code === 'string' &&
        Object.hasOwn(errorTexts, item.code) &&
        (!item.field || !!form?.elements.namedItem(item.field)),
    );
  return understood ? (errors as FormError[]) : [{ code: BROKEN }];
}

/** Checks, errors and sending, the same for every form. Inputs keep their own text. */
export function useForm<Data extends Record<string, string>>({
  schema,
  send,
  lateFields = [],
}: Options<Data>) {
  type Name = keyof Data & string;

  const formRef = useRef<HTMLFormElement>(null);
  const ready = useReady();
  const [values, setValues] = useState<Record<string, string>>({});
  const [shown, setShown] = useState<Record<string, boolean>>({});
  const [serverErrors, setServerErrors] = useState<FormError[]>([]);
  const [sending, setSending] = useState(false);

  const check = schema.safeParse(values);
  const canSend =
    ready &&
    check.success &&
    !sending &&
    !serverErrors.some(({ field }) => field);

  const errorIn = (name: string, text: Record<string, string>) => {
    const result = schema.safeParse(text);
    return result.success
      ? undefined
      : result.error.issues.find(({ path }) => path[0] === name)?.message;
  };

  const isLate = (name: string) => lateFields.some((late) => late === name);

  // The browser may fill the fields before the page is ready to notice it.
  useEffect(() => {
    const filled = [...(formRef.current?.elements ?? [])].filter(
      (element): element is HTMLInputElement =>
        element instanceof HTMLInputElement && element.value !== '',
    );
    setValues(
      Object.fromEntries(filled.map(({ name, value }) => [name, value])),
    );
    setShown(
      Object.fromEntries(
        filled.map((input) => [
          input.name,
          !isLate(input.name) || input !== document.activeElement,
        ]),
      ),
    );
    // Only what is there at the start; onChange follows every later change.
    // oxlint-disable-next-line react/exhaustive-deps
  }, []);

  const change = (name: Name, value: string) => {
    const next = { ...values, [name]: value };
    setValues(next);
    setShown({
      ...shown,
      // A late error that is already visible stays until the text is right.
      [name]:
        !isLate(name) ||
        (!!shown[name] && !!errorIn(name, values) && !!errorIn(name, next)),
    });
    setServerErrors(
      serverErrors.filter(({ field }) => field && field !== name),
    );
  };

  const leave = (name: Name) => {
    if (name in values) {
      setShown({ ...shown, [name]: true });
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!canSend) {
      return;
    }
    setSending(true);
    setServerErrors([]);
    try {
      await send(check.data);
    } catch (error) {
      setServerErrors(serverErrorsFrom(error, formRef.current));
      setSending(false);
    }
  };

  return {
    formProps: { ref: formRef, noValidate: true, onSubmit: submit },
    field: (name: Name) => ({
      name,
      readOnly: sending,
      error:
        serverErrors.find(({ field }) => field === name)?.code ??
        (shown[name] ? errorIn(name, values) : undefined),
      onValueChange: (value: string) => change(name, value),
      onBlur: () => leave(name),
    }),
    formError: serverErrors.find(({ field }) => !field)?.code,
    canSend,
  };
}
