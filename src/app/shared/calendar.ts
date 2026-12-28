import { ChangeDetectionStrategy, Component, computed, effect, inject, input, model, signal, untracked } from '@angular/core';
import { I18n } from '../core/i18n';
import { Icon } from './icon';

export interface CalDay { date: string; off: boolean; note: string }
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Month grid. Only the days passed in can be chosen; each is a real radio button, so arrow keys work. */
@Component({
  selector: 'app-calendar', imports: [Icon], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
  <div class="cal">
    <header>
      <button type="button" (click)="move(-1)" [disabled]="at() === 0" [attr.aria-label]="i.t('prev')"><app-icon name="back" /></button>
      <strong aria-live="polite">{{ title() }}</strong>
      <button type="button" (click)="move(1)" [disabled]="at() >= months().length - 1" [attr.aria-label]="i.t('nextPg')"><app-icon name="arrow" /></button>
    </header>
    <div class="week" aria-hidden="true">@for (w of weekdays(); track $index) { <span>{{ w }}</span> }</div>
    @for (m of [month()]; track m) {
      <div class="grid" role="radiogroup" [attr.aria-label]="label()">
        @for (c of cells(); track $index) {
          @if (!c) { <span></span> }
          @else if (c.day) {
            <label [class.full]="c.day.off">
              <input type="radio" name="d" [value]="c.date" [checked]="value() === c.date" (change)="value.set(c.date)" [attr.aria-label]="i.date(c.date) + ', ' + c.day.note">
              <span><b>{{ i.day(c.date) }}</b><i></i></span>
            </label>
          } @else { <span class="no">{{ i.day(c.date) }}</span> }
        }
      </div>
    }
  </div>`,
})
export class Calendar {
  i = inject(I18n);
  days = input.required<CalDay[]>(); value = model(''); label = input('');
  at = signal(0);
  months = computed(() => [...new Set(this.days().map(d => d.date.slice(0, 7)))]);
  month = computed(() => this.months()[this.at()] ?? this.months()[0] ?? '');
  title = computed(() => `${this.i.month(this.month() + '-01')} ${this.month().slice(0, 4)}`);
  /** 4 January 2026 was a Sunday. */
  weekdays = computed(() => Array.from({ length: 7 }, (_, k) => this.i.weekday(iso(Date.UTC(2026, 0, 4 + k)))));
  cells = computed(() => {
    const [y, m] = this.month().split('-').map(Number);
    if (!y) return [];
    const lead = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(), length = new Date(Date.UTC(y, m, 0)).getUTCDate();
    return [...Array<null>(lead).fill(null), ...Array.from({ length }, (_, k) => {
      const date = iso(Date.UTC(y, m - 1, k + 1));
      return { date, day: this.days().find(d => d.date === date) };
    })];
  });
  constructor() {
    // Show the month of the chosen date, or the first month when the list of days changes.
    effect(() => {
      const months = this.months(), v = this.value();
      untracked(() => this.at.set(Math.max(0, months.indexOf(v.slice(0, 7)))));
    });
  }
  move(step: number) { this.at.update(n => Math.min(Math.max(n + step, 0), this.months().length - 1)); }
}
