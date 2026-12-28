import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Screen } from '../core/base';
import { Checkbox, PhoneField, Radio, RadioGroup, TextField, formatMobile } from '../shared/forms';
import { LoadingButton } from '../shared/loading-button';
import { Calendar } from '../shared/calendar';
import { Icon } from '../shared/icon';
import { Qty } from '../shared/qty';
import { Ticket } from '../shared/ticket';

@Component({
  selector: 'app-book',
  imports: [
    FormsModule,
    RouterLink,
    Qty,
    Ticket,
    Icon,
    Calendar,
    TextField,
    PhoneField,
    Checkbox,
    Radio,
    RadioGroup,
    LoadingButton,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './book.html',
})
export class Book extends Screen {
  id = input<string>();
  dateParam = input<string>(undefined, { alias: 'date' });
  readonly formatMobile = formatMobile;
  private el = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly stepNames = ['stChoose', 'stDetails', 'stConfirm'] as const;
  readonly petals = Array.from({ length: 18 }, (_, k) => k + 1);
  step = signal(1);
  festId = signal('');
  date = signal('');
  slotId = signal('');
  name = signal('');
  mobile = signal('');
  people = signal(2);
  assist = signal(false);
  email = signal('');
  note = signal('');
  bad = signal('');
  ref = signal('');
  wait = signal(false);
  /** One key per attempt: a double tap or a retry can only ever make one booking. */
  private key = crypto.randomUUID();

  fests = computed(() =>
    this.db.festivals.filter((f) => f.status === 'published' && this.openDates(f.id).length),
  );
  fest = computed(() => this.fests().find((f) => f.id === this.festId()));
  dates = computed(() => this.openDates(this.festId()));
  slots = computed(() =>
    this.db.slots
      .filter((s) => s.festivalId === this.festId() && s.date === this.date())
      .sort((a, b) => a.start.localeCompare(b.start))
      .map((s) => {
        const left = this.R.placesLeft(this.db, s);
        return {
          ...s,
          left,
          state: this.R.slotState(this.db, s, this.api.now()),
          pct: 100 - (left / s.capacity) * 100,
        };
      }),
  );
  calendarDays = computed(() =>
    this.dates().map((date) => {
      const s = this.db.slots.filter((x) => x.festivalId === this.festId() && x.date === date);
      const open = s.filter((x) => this.R.slotState(this.db, x, this.api.now()) === 'open'),
        left = open.reduce((n, x) => n + this.R.placesLeft(this.db, x), 0);
      const full = s.some((x) => this.R.slotState(this.db, x, this.api.now()) === 'full');
      return {
        date,
        off: left <= 0,
        note: left > 0 ? this.t('left', left) : this.t(full ? 'full' : 'closed'),
      };
    }),
  );
  slot = computed(() => this.slots().find((s) => s.id === this.slotId()));
  most = computed(() => Math.min(this.db.settings.maxPeople, Math.max(this.slot()?.left ?? 1, 1)));
  cleanMobile = computed(() =>
    this.mobile()
      .replace(/[\s-]/g, '')
      .replace(/^(\+91|0)(?=\d{10}$)/, ''),
  );

  constructor() {
    super();
    effect(() => {
      const id = this.id(),
        d = this.dateParam();
      untracked(() => {
        this.setFest(
          id && this.fests().some((f) => f.id === id)
            ? id
            : this.fests().length === 1
              ? this.fests()[0].id
              : '',
        );
        if (d && this.dates().includes(d)) this.date.set(d);
      });
    });
  }
  private openDates(id: string) {
    return [
      ...new Set(
        this.db.slots
          .filter(
            (s) =>
              s.festivalId === id &&
              ['open', 'full', 'closed'].includes(this.R.slotState(this.db, s, this.api.now())),
          )
          .map((s) => s.date),
      ),
    ].sort();
  }
  setFest(id: string) {
    this.festId.set(id);
    this.slotId.set('');
    this.date.set(this.openDates(id).length === 1 ? this.openDates(id)[0] : '');
  }
  go(n: number, keepError = false) {
    if (!keepError) this.error.set('');
    if (n > 1) this.people.update((p) => Math.min(p, this.most()));
    this.step.set(n);
    window.scrollTo(0, 0);
    setTimeout(() => this.el.nativeElement.querySelector('h1')?.focus());
  }
  toReview() {
    this.bad.set('');
    try {
      this.R.checkPerson(this.name(), this.cleanMobile(), this.email().trim());
      this.go(3);
    } catch (e) {
      this.error.set(this.message(e));
      const c = (e as { code: string }).code;
      this.bad.set(c === 'bad_name' ? 'name' : c === 'bad_mobile' ? 'mobile' : 'email');
      if (this.bad() !== 'email') document.getElementById(this.bad())?.focus();
    }
  }
  async confirm() {
    const r = await this.act(() =>
      this.api.book({
        key: this.key,
        slotId: this.slotId(),
        name: this.name(),
        mobile: this.cleanMobile(),
        people: this.people(),
        assist: this.assist(),
        email: this.email().trim() || undefined,
        note: this.note().trim() || undefined,
      }),
    );
    if (r) {
      this.ref.set(r.value.ref);
      this.wait.set(r.value.status === 'pending');
      this.go(4);
      void this.alerts.success(this.t(this.wait() ? 'doneWait' : 'done'), this.ref());
      return;
    }
    if (this.error() === this.t('e_slot_full') || this.error() === this.t('e_slot_closed')) {
      this.slotId.set('');
      this.go(1, true);
    }
  }
}
