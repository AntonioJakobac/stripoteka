import { Module } from '@nestjs/common';
import { AuthenticationModule } from '@nestjs/authentication';
import { ThrottlerModule } from '@nestjs/throttler';
import { readSettings } from '../settings.js';
import { attemptLimits } from './attempts.guard.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { SessionCookie } from './session-cookie.js';
import { SessionsRepository } from './sessions.repository.js';
import { UsersRepository } from './users.repository.js';

/** Adds a guard to the whole API: every route needs a signed-in user, unless it is `@Public()`. */
@Module({
  imports: [
    AuthenticationModule.forRootAsync({
      useFactory: () => ({
        session: {
          idleTtl: '30d',
          absoluteTtl: '90d',
          trustedOrigins: [readSettings().siteOrigin],
        },
      }),
    }),
    ThrottlerModule.forRootAsync({ useFactory: attemptLimits }),
  ],
  controllers: [AuthController],
  providers: [AuthService, UsersRepository, SessionsRepository, SessionCookie],
})
export class AuthModule {}
