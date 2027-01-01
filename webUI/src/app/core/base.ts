import { Directive, ErrorHandler, Injectable, inject, signal } from '@angular/core';
import { Alerts } from './alerts';
import { I18n } from './i18n';
import type { Bi, BookingStatus, Db } from './models';
import * as rules from './rules';
import type { Key } from './strings';
import { TempleApi } from './temple-api';

/** Short notes and problems. Successes use Alerts. */
@Injectable({ providedIn: 'root' })
export class Toast {
  readonly text = signal('');
  private timer = 0;
  show(text: string) {
    this.text.set(text);
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.text.set(''), 4500);
  }
}

/** What every screen needs: data, text in the chosen language, and rule errors as plain messages. */
@Directive()
export abstract class Screen {
  readonly api = inject(TempleApi);
  readonly i18n = inject(I18n);
  readonly toast = inject(Toast);
  readonly alerts = inject(Alerts);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly rules = rules;
  private errors = inject(ErrorHandler);
  /** Screens are only shown once data has loaded. */
  get db(): Db {
    return this.api.db()!;
  }
  /** A text from strings.ts in the chosen language. */
  t(key: Key, ...args: (string | number)[]) {
    return this.i18n.t(key, ...args);
  }
  /** The Tamil or English half of a text that is stored in both languages. */
  localText(text: Bi) {
    return this.i18n.localText(text);
  }
  statusText(status: BookingStatus) {
    return this.t(`s_${status}`);
  }
  message(problem: unknown): string {
    if (problem instanceof rules.RuleError)
      return this.t(`e_${problem.code}`, this.readable(problem.detail));
    // A fault in the app itself. The person gets a plain message, and the console gets the details.
    this.errors.handleError(problem);
    return this.t('e_server_error');
  }
  /** Dates in a detail are shown as people write them. */
  private readable(detail: string) {
    if (/^\d{4}-\d\d-\d\dT/.test(detail)) return this.i18n.dateTime(detail);
    return /^\d{4}-\d\d-\d\d$/.test(detail) ? this.i18n.date(detail) : detail;
  }
  /** Runs one command: blocks double taps, shows the message if a rule refuses. */
  async act<T>(work: () => Promise<T>, ok?: string): Promise<{ value: T } | null> {
    if (this.busy()) return null;
    this.busy.set(true);
    this.error.set('');
    try {
      const value = await work();
      if (ok) void this.alerts.success(ok);
      return { value };
    } catch (problem) {
      this.error.set(this.message(problem));
      return null;
    } finally {
      this.busy.set(false);
    }
  }
}
