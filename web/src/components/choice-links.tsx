import Link from 'next/link';

type Props = {
  label: string;
  choices: { href: string; text: string; isCurrent: boolean }[];
};

/** Shows the same page in a few ways, each with its own address. */
export function ChoiceLinks({ label, choices }: Props) {
  return (
    <nav aria-label={label} className="flex flex-wrap gap-2.5">
      {choices.map(({ href, text, isCurrent }) => (
        <Link
          key={href}
          href={href}
          prefetch={false}
          aria-current={isCurrent ? 'page' : undefined}
          className={`rounded-control border px-4.5 leading-[50px] font-extrabold no-underline ${isCurrent ? 'border-petrol bg-petrol text-white hover:text-white' : 'border-field bg-paper'}`}
        >
          {text}
        </Link>
      ))}
    </nav>
  );
}
