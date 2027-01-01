import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { I18n } from '../../core/i18n';
import { TempleApi } from '../../core/temple-api';
import { Icon } from '../icon';
import { WEEK, addDays, addMonths, monthDays } from '../month';
import { formControl, nextId } from './control';
import { PopupControl } from './popup-control';

const pad = (number: number) => String(number).padStart(2, '0');
const DEFAULT_TIME = '18:00';

/**
 * Date, time, or date and time picker drawn by the app instead of the browser.
 * Values use the native input formats: "2027-03-05", "18:30" and "2027-03-05T18:30".
 */
@Component({
  selector: 'app-date-field',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'field' },
  providers: [formControl(() => DateField)],
  templateUrl: './date-field.html',
  styleUrls: ['./field.scss', './popup.scss', './date-field.scss'],
})
export class DateField extends PopupControl<string> {
  i18n = inject(I18n);
  private api = inject(TempleApi);
  label = input.required<string>();
  inputId = input(nextId());
  /** Marks the label with a star. The screens and booking rules do the checking. */
  required = input(false, { transform: booleanAttribute });
  name = input('');
  mode = input<'date' | 'time' | 'datetime'>('date');
  invalid = input(false);
  /** Dates that cannot be chosen, separated by spaces. */
  taken = input([], { transform: (dates: string) => dates.split(' ').filter(Boolean) });
  date = signal('');
  time = signal('');
  /** The day the arrow keys are on; its month is the one shown. */
  cursor = signal('');

  today = computed(() => this.api.now().slice(0, 10));
  hasDate = computed(() => this.mode() !== 'time');
  hasTime = computed(() => this.mode() !== 'date');
  days = computed(() => monthDays(this.cursor().slice(0, 7)));
  weekdays = computed(() => WEEK.map((day) => this.i18n.weekday(day)));
  title = computed(() => `${this.i18n.month(this.cursor())} ${this.cursor().slice(0, 4)}`);
  text = computed(() => {
    if (!this.value()) return '';
    const day = this.date() && `${this.i18n.shortDate(this.date())} ${this.date().slice(0, 4)}`;
    return [day, this.time() && this.i18n.time(this.time())].filter(Boolean).join(', ');
  });
  readonly hours = Array.from({ length: 12 }, (_, index) => index + 1);
  /** Every five minutes, plus the saved minute if it falls between. */
  minutes = computed(() => {
    const steps = Array.from({ length: 12 }, (_, index) => index * 5);
    const saved = this.time() ? this.clock().minute : 0;
    return [...new Set([...steps, saved])].sort((a, b) => a - b);
  });
  clock = computed(() => {
    const [hour, minute] = (this.time() || DEFAULT_TIME).split(':').map(Number);
    return { hour: hour % 12 || 12, minute, pm: hour >= 12 };
  });

  override writeValue(value: string | null) {
    super.writeValue(value);
    const text = value ?? '';
    this.date.set(this.mode() === 'time' ? '' : text.slice(0, 10));
    this.time.set(this.mode() === 'time' ? text : text.slice(11, 16));
  }

  pickDate(date: string) {
    if (this.taken().includes(date)) return;
    this.date.set(date);
    this.cursor.set(date);
    if (this.hasTime() && !this.time()) {
      this.time.set(DEFAULT_TIME);
      this.afterRender(() => this.showTime());
    }
    this.save();
    if (!this.hasTime()) this.close();
  }
  pickTime(part: Partial<{ hour: number; minute: number; pm: boolean }>) {
    const { hour, minute, pm } = { ...this.clock(), ...part };
    this.time.set(`${pad((hour % 12) + (pm ? 12 : 0))}:${pad(minute)}`);
    this.save();
  }
  private save() {
    if (this.mode() === 'date') this.update(this.date());
    else if (this.mode() === 'time') this.update(this.time());
    else if (this.date()) this.update(`${this.date()}T${this.time()}`);
  }

  move(months: number) {
    this.cursor.update((date) => addMonths(date, months));
  }
  key(event: KeyboardEvent) {
    const day = this.cursor();
    const weekday = new Date(day).getUTCDay();
    const next: Record<string, () => string> = {
      ArrowLeft: () => addDays(day, -1),
      ArrowRight: () => addDays(day, 1),
      ArrowUp: () => addDays(day, -7),
      ArrowDown: () => addDays(day, 7),
      Home: () => addDays(day, -weekday),
      End: () => addDays(day, 6 - weekday),
      PageUp: () => addMonths(day, -1),
      PageDown: () => addMonths(day, 1),
    };
    if (!next[event.key]) return;
    event.preventDefault();
    this.cursor.set(next[event.key]());
    this.afterRender(() => this.find('.days [tabindex="0"]')?.focus());
  }

  protected opening() {
    this.cursor.set(this.date() || this.today());
  }
  protected opened() {
    this.showTime();
    this.find('.days [tabindex="0"], .times [aria-pressed="true"]')?.focus({
      preventScroll: true,
    });
  }

  /** Scrolls the hour and minute lists to the chosen time. */
  private showTime() {
    this.panel()
      .nativeElement.querySelectorAll<HTMLElement>('.times [aria-pressed="true"]')
      .forEach((option) => {
        const list = option.parentElement!;
        list.scrollTop = option.offsetTop - (list.clientHeight - option.clientHeight) / 2;
      });
  }
}
