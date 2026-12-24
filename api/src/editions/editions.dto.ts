import { ApiProperty } from '@nestjs/swagger';
import { LinkDto } from '../common/link.dto.js';
import { CoverDto } from '../covers/covers.dto.js';
import { AuthorRole } from '../generated/prisma/enums.js';
import { RatingSummaryDto } from '../ratings/ratings.dto.js';

export class EditionAuthorDto {
  name: string;

  @ApiProperty({ enum: AuthorRole, enumName: 'AuthorRole' })
  role: AuthorRole;
}

export class OtherEditionDto {
  slug: string;
  title: string;
  year: number | null;
  cover: CoverDto | null;
  publisher: LinkDto;
}

export class EditionDto {
  id: number;
  slug: string;
  title: string;
  number: number | null;
  year: number | null;
  pageCount: number | null;
  cover: CoverDto | null;
  /** The story, shared by every edition of the same work. */
  description: string | null;
  series: LinkDto;
  publisher: LinkDto;
  authors: EditionAuthorDto[];
  rating: RatingSummaryDto;
  otherEditions: OtherEditionDto[];
}
