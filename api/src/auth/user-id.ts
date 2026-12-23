import { Injectable, PipeTransform } from '@nestjs/common';
import { CurrentSession, SessionRecord } from '@nestjs/authentication';

@Injectable()
class UserIdPipe implements PipeTransform<SessionRecord, number> {
  transform({ userId }: SessionRecord) {
    return Number(userId);
  }
}

/** The id of the signed-in user. `@CurrentUser()` has no id, because `GET /me` returns it whole. */
export const UserId = () => CurrentSession(UserIdPipe);
