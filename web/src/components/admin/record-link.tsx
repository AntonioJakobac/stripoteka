import Link from 'next/link';

type Props = { path: string; name: string };

/** As tall as a button, so it is easy to tap. */
export function RecordLink({ path, name }: Props) {
  return (
    // A prefetch would load the form of every record on the list.
    <Link
      href={path}
      prefetch={false}
      className="-my-2.5 inline-block py-2.5 font-extrabold"
    >
      {name}
    </Link>
  );
}
