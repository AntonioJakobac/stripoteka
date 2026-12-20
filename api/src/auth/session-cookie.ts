import { Injectable } from '@nestjs/common';
import {
  AuthenticationRegistry,
  SessionCookieProvider,
  SessionRecord,
} from '@nestjs/authentication';
import { CurrentUserDto } from './auth.dto.js';

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: CurrentUserDto;
    sessionExtra: { user: CurrentUserDto };
  }
}

/** Tells the guard who is signed in, from the session that the cookie points to. */
@Injectable()
export class SessionCookie extends SessionCookieProvider<CurrentUserDto> {
  constructor(registry: AuthenticationRegistry) {
    super();
    registry.registerProvider(this);
  }

  validate(session: SessionRecord) {
    return session.extra?.user ?? null;
  }
}
