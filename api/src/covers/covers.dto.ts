/** Paths of the images on this server, and what to show with them. */
export class CoverDto {
  small: string;
  medium: string;
  large: string;
  source: string;
  /** The size of the large image; the others have the same shape. */
  width: number;
  height: number;
}

export class AdminCoverDto {
  /** The form sends it back when only the source or the permission changes. */
  name: string;
  source: string;
  allowed: boolean;
}
