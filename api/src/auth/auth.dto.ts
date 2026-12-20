export class AccountDto {
  shelfName: string;
  slug: string;
}

export class CurrentUserDto extends AccountDto {
  isEditor: boolean;
}
