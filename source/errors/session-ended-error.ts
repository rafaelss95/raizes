import { sessionEndedText } from '#source/client/texts/session-texts';
import { RefusalError } from '#source/errors/refusal-error';
import { GUEST_SESSION_IN_HOURS } from '#source/infrastructure/guest-session';
import { HttpStatus } from '#source/infrastructure/http-status';

export class SessionEndedError extends RefusalError {
  constructor() {
    super(HttpStatus.UNAUTHORIZED, sessionEndedText(GUEST_SESSION_IN_HOURS));
    this.name = 'SessionEndedError';
  }
}
