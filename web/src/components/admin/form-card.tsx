import type { ReactNode } from 'react';

type Props = {
  /** Missing when the whole form is one card. */
  title?: string;
  text?: string;
  children: ReactNode;
};

const cardClass = 'min-w-0 rounded-card border border-line bg-white p-5 md:p-6';

export function FormCard({ title, text, children }: Props) {
  const fields = <div className="flex flex-col gap-4">{children}</div>;
  if (!title) {
    return <div className={cardClass}>{fields}</div>;
  }

  return (
    <fieldset className={cardClass}>
      {/* Floated, because a legend would otherwise stand on the border. */}
      <legend className="float-left mb-1 w-full font-extrabold text-[22px] leading-tight">
        {title}
      </legend>
      <div className="clear-both pt-2">
        {text && <p className="mb-4 max-w-[64ch]">{text}</p>}
        {fields}
      </div>
    </fieldset>
  );
}

/** Fields next to each other, or one under another when there is no room. */
export function FieldRow({ children }: { children: ReactNode }) {
  return <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">{children}</div>;
}
