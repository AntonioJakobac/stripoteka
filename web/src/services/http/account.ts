import type { SignIn, SignUp } from '@stripoteka/schemas';
import { ApiBase, type Schemas } from './api-base';

export type Account = Schemas['AccountDto'];
export type CurrentUser = Schemas['CurrentUserDto'];

const FORM = { timeoutMs: 10_000 };

class AccountApi extends ApiBase {
  signUp(form: SignUp) {
    return this.post<Account>('/auth/sign-up', form, FORM);
  }

  signIn(form: SignIn) {
    return this.post<Account>('/auth/sign-in', form, FORM);
  }

  signOut() {
    return this.post<void>('/auth/sign-out', undefined, FORM);
  }

  /** For pages made on the server, which have to pass on the visitor's cookie. */
  getCurrent(cookie: string) {
    return this.get<CurrentUser>('/me', {
      timeoutMs: 2000,
      headers: { Cookie: cookie },
    });
  }
}

export const accountApi = new AccountApi();
