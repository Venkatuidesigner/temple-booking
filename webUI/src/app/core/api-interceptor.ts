import { HttpInterceptorFn } from '@angular/common/http';
import { Injector, inject } from '@angular/core';
import { catchError, retry, throwError, timeout, timer } from 'rxjs';
import { environment } from '../../environments/environment';
import { Access } from './access';
import { isPassing, toRuleError } from './api-errors';
import { Auth } from './auth';

const LONGEST_WAIT = 20_000;
/** A picture takes longer on a slow phone connection. */
const LONGEST_UPLOAD = 60_000;
const READ_TRIES = 2;
const PAUSE = 600;

/**
 * Every call to the server passes here. It adds the token, gives up after a while, tries a failed
 * read again, and turns each problem into a RuleError.
 */
export const apiInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith(environment.apiAddress)) return next(request);
  const auth = inject(Auth);
  const injector = inject(Injector);
  const token = auth.token();
  const sent = token
    ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : request;

  return next(sent).pipe(
    timeout(request.body instanceof FormData ? LONGEST_UPLOAD : LONGEST_WAIT),
    retry({
      // Only reading is repeated. A change could have been saved before the connection broke.
      count: request.method === 'GET' ? READ_TRIES : 0,
      delay: (problem, attempt) =>
        isPassing(problem) ? timer(attempt * PAUSE) : throwError(() => problem),
    }),
    catchError((problem) => {
      const refused = toRuleError(problem);
      // Another request may have ended this sign-in already, or the person signed in again.
      if (refused.code === 'signed_out' && token && token === auth.token())
        void injector.get(Access).sessionEnded();
      return throwError(() => refused);
    }),
  );
};
