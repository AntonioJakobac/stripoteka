/** Says which row of the file something is about. */
export function PlaceTag({ children }: { children: string }) {
  return (
    <span className="mr-2 inline-block rounded-control border border-field bg-sand px-2.5 text-[15px] leading-6 font-extrabold whitespace-nowrap">
      {children}
    </span>
  );
}
