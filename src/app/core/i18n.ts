import { Injectable, effect, signal } from '@angular/core';
import type { Bi, Lang, Slot } from './models';
import { Key, STRINGS } from './strings';

const store = {
  get: (k: string) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set: (k: string, v: string) => {
    try {
      localStorage.setItem(k, v);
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
    this.lang.update((l) => (l === 'ta' ? 'en' : 'ta'));
  }

  t(key: Key, ...args: (string | number)[]): string {
    return args.reduce<string>(
      (s, a, i) => s.replaceAll(`{${i}}`, String(a)),
      STRINGS[key][this.lang() === 'en' ? 0 : 1],
    );
  }
  b(text: Bi): string {
    return text[this.lang()];
  }
  people(n: number) {
    return n === 1 ? this.t('person1') : this.t('people', n);
  }

  private fmt(iso: string, o: Intl.DateTimeFormatOptions) {
    return new Intl.DateTimeFormat(this.lang() === 'ta' ? 'ta-IN' : 'en-IN', {
      ...o,
      timeZone: 'UTC',
    }).format(new Date(iso.slice(0, 10) + 'T00:00:00Z'));
  }
  date(iso: string) {
    return `${this.fmt(iso, { day: 'numeric', month: 'long' })}, ${this.fmt(iso, { weekday: 'long' })}`;
  }
  shortDate(iso: string) {
    return this.fmt(iso, { day: 'numeric', month: 'short' });
  }
  weekday(iso: string) {
    return this.fmt(iso, { weekday: 'short' });
  }
  day(iso: string) {
    return String(+iso.slice(8, 10));
  }
  month(iso: string) {
    return this.fmt(iso, { month: 'long' });
  }

  /** "6 AM" or "காலை 6 மணி" */
  time(hm: string) {
    const [h, m] = hm.split(':').map(Number),
      n = `${h % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''}`;
    if (this.lang() === 'en') return `${n} ${h < 12 ? 'AM' : 'PM'}`;
    return `${h < 4 ? 'இரவு' : h < 12 ? 'காலை' : h < 16 ? 'மதியம்' : h < 19 ? 'மாலை' : 'இரவு'} ${n}`;
  }
  slot(s: Pick<Slot, 'start' | 'end'>) {
    return `${this.time(s.start)} – ${this.time(s.end)}`;
  }
  dateTime(iso: string) {
    return `${this.shortDate(iso)}, ${this.time(iso.slice(11, 16))}`;
  }
}
