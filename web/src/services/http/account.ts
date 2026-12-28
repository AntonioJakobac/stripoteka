import type { SignIn, SignUp } from '@stripoteka/schemas';
import { ApiBase, FORM, onServer, type Schemas } from './api-base';

export type Account = Schemas['AccountDto'];
export type CurrentUser = Schemas['CurrentUserDto'];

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

  getCurrent(cookie: string) {
    return this.get<CurrentUser>('/me', onServer(cookie));
  }
}

export const accountApi = new AccountApi();
