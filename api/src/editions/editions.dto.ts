import { ApiProperty } from '@nestjs/swagger';
import { LinkDto } from '../common/link.dto.js';
import { AuthorRole } from '../generated/prisma/enums.js';

export class EditionAuthorDto {
  name: string;

  @ApiProperty({ enum: AuthorRole, enumName: 'AuthorRole' })
  role: AuthorRole;
}

export class OtherEditionDto {
  slug: string;
  title: string;
  year: number | null;
  publisher: LinkDto;
}

export class EditionDto {
  id: number;
  slug: string;
  title: string;
  number: number | null;
  year: number | null;
  pageCount: number | null;
  coverPath: string | null;
  /** The story, shared by every edition of the same work. */
  description: string | null;
  series: LinkDto;
  publisher: LinkDto;
  authors: EditionAuthorDto[];
  otherEditions: OtherEditionDto[];
}
