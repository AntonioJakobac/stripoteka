import { type FormEvent, useEffect, useRef, useState } from 'react';
import { useReady } from '@/hooks/use-ready';
import {
  type FormError,
  formErrorsFrom,
  type StatusCodes,
} from '@/lib/form-errors';

/** What is written in each field. An empty field may be missing. */
export type FormValues = Record<string, string | undefined>;

type Schema<Data> = {
  safeParse(values: unknown):
    | { success: true; data: Data }
    | {
        success: false;
        error: { issues: { path: PropertyKey[]; message: string }[] };
      };
};

export type FormOptions<Data> = {
  schema: Schema<Data>;
  /** Turns the texts into what the schema checks, when they are not the same. */
  read?: (values: FormValues) => unknown;
  /** Sends the form and opens the next page. The form stays locked after it succeeds. */
  send: (data: Data) => Promise<void>;
  /** Fields whose error waits until the visitor leaves them. */
  lateFields?: (keyof Data & string)[];
  statusCodes?: StatusCodes;
  /** A change of the first field may also solve what the server said about the second. */
  related?: [changed: string, solved: string];
};

/** The same text that `onValueChange` would send. */
function textIn(element: Element) {
  if (element instanceof HTMLInputElement && element.type === 'checkbox') {
    return element.checked ? element.value : '';
  }
  return element instanceof HTMLInputElement ||
    element instanceof HTMLSelectElement ||
    element instanceof HTMLTextAreaElement
    ? element.value
    : '';
}

/** Checks, errors and sending, the same for every form. Inputs keep their own text. */
export function useForm<Data>({
  schema,
  read = (values) => values,
  send,
  lateFields = [],
  statusCodes,
  related,
}: FormOptions<Data>) {
  type Name = keyof Data & string;

  const formRef = useRef<HTMLFormElement>(null);
  const ready = useReady();
  const [values, setValues] = useState<FormValues>({});
  const [shown, setShown] = useState<Record<string, boolean>>({});
  const [serverErrors, setServerErrors] = useState<FormError[]>([]);
  const [sending, setSending] = useState(false);

  const checkText = (text: FormValues) => schema.safeParse(read(text));
  const check = checkText(values);
  const canSend =
    ready &&
    check.success &&
    !sending &&
    !serverErrors.some(({ field }) => field);

  const errorIn = (name: string, text: FormValues) => {
    const result = checkText(text);
    return result.success
      ? undefined
      : result.error.issues.find(({ path }) => path[0] === name)?.message;
  };

  const isLate = (name: string) => lateFields.some((late) => late === name);

  // The browser may fill the fields before the page is ready to notice it.
  useEffect(() => {
    const filled = [...(formRef.current?.elements ?? [])]
      .map((element) => ({
        element,
        name: element.getAttribute('name') ?? '',
        value: textIn(element),
      }))
      .filter(({ name, value }) => name && value);
    setValues(
      Object.fromEntries(filled.map(({ name, value }) => [name, value])),
    );
    setShown(
      Object.fromEntries(
        filled.map(({ element, name }) => [
          name,
          !isLate(name) || element !== document.activeElement,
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
    const solved = related?.[0] === name ? related[1] : name;
    setServerErrors(
      serverErrors.filter(
        ({ field }) => field && field !== name && field !== solved,
      ),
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
      const hasField = (name: string) =>
        !!formRef.current?.elements.namedItem(name);
      setServerErrors(formErrorsFrom(error, hasField, statusCodes));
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
