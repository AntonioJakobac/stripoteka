import { HttpStatus, Injectable } from '@nestjs/common';
import { PasswordHasher, SignInService } from '@nestjs/authentication';
import { SignIn, SignUp } from '@stripoteka/schemas';
import { ApiErrorDto } from '../common/api-error.dto.js';
import { apiError } from '../common/api-error.js';
import { AccountDto } from './auth.dto.js';
import { isReserved, toProfileSlug } from './profile-slug.js';
import { UsersRepository } from './users.repository.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersRepository,
    private readonly passwords: PasswordHasher,
    private readonly sessions: SignInService,
  ) {}

  async signUp({ shelfName, email, password }: SignUp): Promise<AccountDto> {
    const slug = toProfileSlug(shelfName);
    await this.assertFree(slug, email);

    const passwordHash = await this.passwords.hash(password);
    const user = await this.users.create({
      shelfName,
      slug,
      email,
      passwordHash,
    });
    if (!user) {
      await this.assertFree(slug, email);
      throw new Error(
        'The account was refused, but its name and email are free.',
      );
    }

    try {
      await this.sessions.signIn(String(user.id));
    } catch (error) {
      // Otherwise the next try would say that the name and the email are taken.
      await this.users.delete(user.id);
      throw error;
    }
    return { shelfName, slug };
  }

  async signIn({ email, password }: SignIn): Promise<AccountDto> {
    // PostgreSQL cannot store a NUL character, so it refuses even to look for one.
    const user = email.includes('\0')
      ? null
      : await this.users.findByEmail(email);
    // Runs for an unknown email too, so the time does not tell which emails have an account.
    const isRight = await this.passwords.verify(password, user?.passwordHash);
    if (!user || !isRight) {
      throw apiError(HttpStatus.UNAUTHORIZED, [{ code: 'WRONG_CREDENTIALS' }]);
    }

    await this.sessions.signIn(String(user.id));
    return { shelfName: user.shelfName, slug: user.slug };
  }

  private async assertFree(slug: string, email: string) {
    const taken = await this.users.findTaken({ slug, email });
    const errors: ApiErrorDto[] = [];
    if (taken.slug || isReserved(slug)) {
      errors.push({ field: 'shelfName', code: 'SHELF_NAME_TAKEN' });
    }
    if (taken.email) {
      errors.push({ field: 'email', code: 'EMAIL_TAKEN' });
    }
    if (errors.length > 0) {
      throw apiError(HttpStatus.CONFLICT, errors);
    }
  }
}
