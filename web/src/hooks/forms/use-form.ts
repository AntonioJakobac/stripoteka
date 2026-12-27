import { type FormEvent, useEffect, useRef, useState } from 'react';
import { useErrorTexts } from '@/hooks/use-error-texts';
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

export type FormOptions<Data, Name extends string = keyof Data & string> = {
  schema: Schema<Data>;
  /** Turns the texts into what the schema checks, when they are not the same. */
  read?: (values: FormValues) => unknown;
  /** What the fields start with. Needed only when some of them are not on the page at first. */
  initial?: FormValues;
  /**
   * Sends the form and opens the next page. The form stays locked after it succeeds.
   * `button` is the value of the pressed button.
   */
  send: (data: Data, button?: string) => Promise<void>;
  /** Fields whose error waits until the visitor leaves them. */
  lateFields?: NoInfer<Name>[];
  statusCodes?: StatusCodes;
  /** Whether a change of one field may also solve what the server said about another. */
  solves?: (changed: string, field: string) => boolean;
  /** The field that shows an error, when it is not the one that the error names. */
  place?: (error: FormError, values: FormValues) => string | undefined;
};

/** The same text that `onValueChange` would send. Nothing for a radio button that is not chosen. */
function textIn(element: Element) {
  if (element instanceof HTMLInputElement && element.type === 'radio') {
    return element.checked ? element.value : undefined;
  }
  if (element instanceof HTMLInputElement && element.type === 'checkbox') {
    return element.checked ? element.value : '';
  }
  return element instanceof HTMLInputElement ||
    element instanceof HTMLSelectElement ||
    element instanceof HTMLTextAreaElement
    ? element.value
    : undefined;
}

/** Checks, errors and sending, the same for every form. Inputs keep their own text. */
export function useForm<Data, Name extends string = keyof Data & string>({
  schema,
  read = (values) => values,
  initial = {},
  send,
  lateFields = [],
  statusCodes,
  solves = () => false,
  place = ({ field }) => field,
}: FormOptions<Data, Name>) {
  const formRef = useRef<HTMLFormElement>(null);
  const ready = useReady();
  const { isKnown } = useErrorTexts();
  const [values, setValues] = useState(initial);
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
      : result.error.issues.find(
          ({ path, message }) =>
            place({ field: path.join('.'), code: message }, text) === name,
        )?.message;
  };

  const isLate = (name: string) => lateFields.some((late) => late === name);

  // The browser may fill the fields before the page is ready to notice it.
  useEffect(() => {
    const found = [...(formRef.current?.elements ?? [])].flatMap((element) => {
      const name = element.getAttribute('name');
      const value = textIn(element);
      return name && (value || (value === '' && name in initial))
        ? [{ element, name, value }]
        : [];
    });
    setValues({
      ...initial,
      ...Object.fromEntries(found.map(({ name, value }) => [name, value])),
    });
    setShown(
      Object.fromEntries(
        found.map(({ element, name }) => [
          name,
          !isLate(name) || element !== document.activeElement,
        ]),
      ),
    );
    // Only what is there at the start; onChange follows every later change.
    // oxlint-disable-next-line react/exhaustive-deps
  }, []);

  const change = (name: string, value: string) => {
    const next = { ...values, [name]: value };
    setValues(next);
    setShown({
      ...shown,
      // A list can have an error of its own, like too many rows.
      [name.split('.')[0]]: true,
      // A late error that is already visible stays until the text is right.
      [name]:
        !isLate(name) ||
        (!!shown[name] && !!errorIn(name, values) && !!errorIn(name, next)),
    });
    setServerErrors(
      serverErrors.filter(
        ({ field }) => field && field !== name && !solves(name, field),
      ),
    );
  };

  const leave = (name: string) => {
    if (name in values) {
      setShown({ ...shown, [name]: true });
    }
  };

  /** Takes out one row of a list, like `authors.1.name`. The rows after it move up. */
  const removeRow = (list: string, index: number) => {
    const renamed = (name: string) => {
      const [, row, rest] = name.startsWith(`${list}.`)
        ? name.split(/\.(\d+)\.(.*)/)
        : [];
      if (row === undefined || Number(row) < index) {
        return [name];
      }
      return Number(row) === index
        ? []
        : [`${list}.${Number(row) - 1}.${rest}`];
    };
    const without = <Value>(record: Record<string, Value>) =>
      Object.fromEntries(
        Object.entries(record).flatMap(([name, value]) =>
          renamed(name).map((next) => [next, value]),
        ),
      );
    setValues(without(values));
    setShown(without(shown));
    setServerErrors(
      serverErrors.flatMap((error) =>
        error.field
          ? renamed(error.field).map((field) => ({ ...error, field }))
          : [],
      ),
    );
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!canSend) {
      return;
    }
    const { submitter } = event.nativeEvent as SubmitEvent;
    setSending(true);
    setServerErrors([]);
    try {
      await send(check.data, submitter?.getAttribute('value') ?? undefined);
    } catch (error) {
      const hasField = (field: string) =>
        !!formRef.current?.elements.namedItem(
          place({ field, code: '' }, values) ?? '',
        );
      setServerErrors(
        formErrorsFrom(error, isKnown, hasField, statusCodes).map((item) => ({
          ...item,
          field: place(item, values),
        })),
      );
      setSending(false);
    }
  };

  const formError = serverErrors.find(({ field }) => !field);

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
    formError: formError?.code,
    /** The comic that is in the way, when the server says that it already exists. */
    existingSlug: formError?.slug,
    values,
    removeRow,
    sending,
    canSend,
  };
}
