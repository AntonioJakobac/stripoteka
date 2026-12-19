type Cover = { coverPath: string | null; coverAllowed: boolean };

/** A cover without permission must never leave the server. */
export function visibleCover({ coverPath, coverAllowed }: Cover) {
  return coverAllowed ? coverPath : null;
}
