import { Injectable, effect, signal } from '@angular/core';
import type { Bi, Lang, Slot } from './models';
import { Key, STRINGS } from './strings';

const store = {
  get: (key: string) => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set: (key: string, value: string) => {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* storage is optional */
    }
  },
};

@Injectable({ providedIn: 'root' })
export class I18n {
  readonly lang = signal<Lang>(store.get('temple-lang') === 'en' ? 'en' : 'ta');
  constructor() {
    effect(() => {
      document.documentElement.lang = this.lang();
      store.set('temple-lang', this.lang());
    });
  }
  toggle() {
    this.lang.update((lang) => (lang === 'ta' ? 'en' : 'ta'));
  }

  t(key: Key, ...args: (string | number)[]): string {
    return args.reduce<string>(
      (text, value, index) => text.replaceAll(`{${index}}`, String(value)),
      STRINGS[key][this.lang() === 'en' ? 0 : 1],
    );
  }
  localText(text: Bi): string {
    return text[this.lang()];
  }
  people(count: number) {
    return count === 1 ? this.t('person1') : this.t('people', count);
  }

  private format(iso: string, options: Intl.DateTimeFormatOptions) {
    return new Intl.DateTimeFormat(this.lang() === 'ta' ? 'ta-IN' : 'en-IN', {
      ...options,
      timeZone: 'UTC',
    }).format(new Date(iso.slice(0, 10) + 'T00:00:00Z'));
  }
  date(iso: string) {
    return `${this.format(iso, { day: 'numeric', month: 'long' })}, ${this.format(iso, { weekday: 'long' })}`;
  }
  shortDate(iso: string) {
    return this.format(iso, { day: 'numeric', month: 'short' });
  }
  weekday(iso: string) {
    return this.format(iso, { weekday: 'short' });
  }
  day(iso: string) {
    return String(+iso.slice(8, 10));
  }
  month(iso: string) {
    return this.format(iso, { month: 'long' });
  }

  /** "6 AM" or "காலை 6 மணி" */
  time(hm: string) {
    const [hour, minute] = hm.split(':').map(Number);
    const clock = `${hour % 12 || 12}${minute ? ':' + String(minute).padStart(2, '0') : ''}`;
    if (this.lang() === 'en') return `${clock} ${hour < 12 ? 'AM' : 'PM'}`;
    return `${hour < 4 ? 'இரவு' : hour < 12 ? 'காலை' : hour < 16 ? 'மதியம்' : hour < 19 ? 'மாலை' : 'இரவு'} ${clock}`;
  }
  slot(slot: Pick<Slot, 'start' | 'end'>) {
    return `${this.time(slot.start)} – ${this.time(slot.end)}`;
  }
  dateTime(iso: string) {
    return `${this.shortDate(iso)}, ${this.time(iso.slice(11, 16))}`;
  }
}
