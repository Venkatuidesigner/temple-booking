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
import { SlotPicker } from '../shared/slot-picker';
import { Trail } from '../shared/trail';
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
    SlotPicker,
    TextField,
    PhoneField,
    Checkbox,
    Radio,
    RadioGroup,
    LoadingButton,
    Trail,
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
  slot = computed(() => this.db.slots.find((s) => s.id === this.slotId()));
  most = computed(() => {
    const slot = this.slot();
    const left = slot ? this.R.placesLeft(this.db, slot) : 1;
    return Math.min(this.db.settings.maxPeople, Math.max(left, 1));
  });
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
        this.setFest(id && this.fests().some((f) => f.id === id) ? id : this.nextFest());
        if (d && this.dates().includes(d)) this.date.set(d);
      });
    });
  }
  /** The next festival to begin, so the calendar shows at once. One already under way comes last. */
  private nextFest() {
    const today = this.api.now().slice(0, 10);
    const list = this.fests();
    return (list.find((f) => f.dates[0].date > today) ?? list[0])?.id ?? '';
  }
  private openDates(id: string) {
    return this.R.bookingDates(this.db, id, this.api.now());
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
