import { Directive, Injectable, inject, signal } from '@angular/core';
import { Alerts } from './alerts';
import { I18n } from './i18n';
import type { Bi, Db } from './models';
import * as R from './rules';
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
  readonly i = inject(I18n);
  readonly toast = inject(Toast);
  readonly alerts = inject(Alerts);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly R = R;
  /** Screens are only shown once data has loaded. */
  get db(): Db {
    return this.api.db()!;
  }
  t(key: Key, ...args: (string | number)[]) {
    return this.i.t(key, ...args);
  }
  b(text: Bi) {
    return this.i.b(text);
  }
  message(e: unknown): string {
    if (!(e instanceof R.RuleError)) throw e;
    const d = /^\d{4}-\d\d-\d\dT/.test(e.detail) ? this.i.dateTime(e.detail) : e.detail;
    return this.t(('e_' + e.code) as Key, d);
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
    } catch (e) {
      this.error.set(this.message(e));
      return null;
    } finally {
      this.busy.set(false);
    }
  }
}
