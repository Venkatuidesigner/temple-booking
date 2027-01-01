import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  model,
  signal,
  untracked,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { I18n } from '../core/i18n';
import { Radio, RadioGroup } from './forms/radio-group';
import { Icon } from './icon';
import { WEEK, monthDays } from './month';

export interface CalDay {
  date: string;
  off: boolean;
  note: string;
}

/** Month grid. Only the days passed in can be chosen; each is a real radio button, so arrow keys work. */
@Component({
  selector: 'app-calendar',
  imports: [FormsModule, Icon, RadioGroup, Radio],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './calendar.html',
})
export class Calendar {
  i18n = inject(I18n);
  days = input.required<CalDay[]>();
  value = model('');
  label = input('');
  at = signal(0);
  months = computed(() => [...new Set(this.days().map((day) => day.date.slice(0, 7)))]);
  month = computed(() => this.months()[this.at()] ?? this.months()[0] ?? '');
  title = computed(() => `${this.i18n.month(this.month() + '-01')} ${this.month().slice(0, 4)}`);
  weekdays = computed(() => WEEK.map((day) => this.i18n.weekday(day)));
  cells = computed(() =>
    monthDays(this.month()).map(
      (date) => date && { date, day: this.days().find((day) => day.date === date) },
    ),
  );
  constructor() {
    // Show the month of the chosen date, or the first month when the list of days changes.
    effect(() => {
      const months = this.months();
      const value = this.value();
      untracked(() => this.at.set(Math.max(0, months.indexOf(value.slice(0, 7)))));
    });
  }
  move(step: number) {
    this.at.update((index) => Math.min(Math.max(index + step, 0), this.months().length - 1));
  }
}
