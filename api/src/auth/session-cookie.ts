import { Injectable } from '@nestjs/common';
import {
  AuthenticationRegistry,
  SessionCookieProvider,
  SessionRecord,
} from '@nestjs/authentication';
import { AccountDto } from './auth.dto.js';

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: AccountDto;
    sessionExtra: { user: AccountDto };
  }
}

/** Tells the guard who is signed in, from the session that the cookie points to. */
@Injectable()
export class SessionCookie extends SessionCookieProvider<AccountDto> {
  constructor(registry: AuthenticationRegistry) {
    super();
    registry.registerProvider(this);
  }

  validate(session: SessionRecord) {
    return session.extra?.user ?? null;
  }
}
