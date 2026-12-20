export class AdminPublisherListItemDto {
  id: number;
  name: string;
}

export class AdminPublisherDto {
  id: number;
  slug: string;
  name: string;
  website: string | null;
  description: string | null;
}
