/** Which shelves of the signed-in user hold an edition. */
export class ShelvesDto {
  owned: boolean;
  read: boolean;
  wanted: boolean;
}

export class DatedShelvesDto extends ShelvesDto {
  /** Just before the shelves were read, in milliseconds. Tells the site which of two answers is newer. */
  asOf: number;
}

export class EditionShelvesDto extends ShelvesDto {
  editionId: number;
}
