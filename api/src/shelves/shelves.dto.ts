/** Which shelves of the signed-in user hold an edition. */
export class ShelvesDto {
  owned: boolean;
  read: boolean;
  wanted: boolean;
}

export class EditionShelvesDto extends ShelvesDto {
  editionId: number;
}
