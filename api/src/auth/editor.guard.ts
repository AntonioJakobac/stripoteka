import {
  applyDecorators,
  CanActivate,
  Controller,
  ExecutionContext,
  Injectable,
  UseGuards,
} from '@nestjs/common';
import { ApiForbiddenResponse, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { Request } from 'express';
import { CurrentUserDto } from './auth.dto.js';

/** Runs after the sign-in guard of the whole API, which has already refused visitors. */
@Injectable()
export class EditorGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const request = context
      .switchToHttp()
      .getRequest<Request & { user?: CurrentUserDto | null }>();
    return request.user?.isEditor === true;
  }
}

/** A controller under /admin. Use it instead of `@Controller()`, so no route is left open. */
export const AdminController = (path: string) =>
  applyDecorators(
    Controller(`admin/${path}`),
    UseGuards(EditorGuard),
    ApiUnauthorizedResponse(),
    ApiForbiddenResponse(),
  );
