import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser, Public, SignInService } from '@nestjs/authentication';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import {
  type SignIn,
  signInSchema,
  type SignUp,
  signUpSchema,
} from '@stripoteka/schemas';
import type { Response } from 'express';
import { ApiErrorsDto } from '../common/api-error.dto.js';
import { AttemptsGuard } from './attempts.guard.js';
import { AccountDto, CurrentUserDto } from './auth.dto.js';
import { AuthService } from './auth.service.js';

@Controller()
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly sessions: SignInService,
  ) {}

  @Public()
  @Post('auth/sign-up')
  @UseGuards(AttemptsGuard)
  @SkipThrottle({ signIn: true, signInEmail: true })
  @ApiBadRequestResponse({ type: ApiErrorsDto })
  @ApiConflictResponse({ type: ApiErrorsDto })
  @ApiTooManyRequestsResponse({ type: ApiErrorsDto })
  signUp(@Body({ schema: signUpSchema }) form: SignUp): Promise<AccountDto> {
    return this.auth.signUp(form);
  }

  @Public()
  @Post('auth/sign-in')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AttemptsGuard)
  @SkipThrottle({ signUp: true })
  @ApiBadRequestResponse({ type: ApiErrorsDto })
  @ApiUnauthorizedResponse({ type: ApiErrorsDto })
  @ApiTooManyRequestsResponse({ type: ApiErrorsDto })
  signIn(@Body({ schema: signInSchema }) form: SignIn): Promise<AccountDto> {
    return this.auth.signIn(form);
  }

  @Public()
  @Post('auth/sign-out')
  @HttpCode(HttpStatus.NO_CONTENT)
  async signOut(@Res({ passthrough: true }) response: Response) {
    try {
      await this.sessions.signOut();
    } catch (error) {
      // signOut() clears the cookie before it deletes the session. If the session is
      // still there, the visitor must stay signed in.
      response.removeHeader('Set-Cookie');
      throw error;
    }
  }

  @Get('me')
  @ApiUnauthorizedResponse()
  me(@CurrentUser() user: CurrentUserDto): CurrentUserDto {
    return user;
  }
}
