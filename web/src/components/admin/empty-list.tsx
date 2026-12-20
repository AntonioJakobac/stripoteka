type Props = { title: string; text?: string };

export function EmptyList({ title, text }: Props) {
  return (
    <div className="rounded-card border-3 border-dashed border-ink px-6 py-10 text-center">
      <h2 className="font-title text-2xl leading-tight">{title}</h2>
      {text && <p className="mt-1.5">{text}</p>}
    </div>
  );
}
