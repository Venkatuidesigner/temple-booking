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
  readonly petals = Array.from({ length: 18 }, (_, index) => index + 1);
  step = signal(1);
  festivalId = signal('');
  date = signal('');
  slotId = signal('');
  name = signal('');
  mobile = signal('');
  people = signal(2);
  assist = signal(false);
  email = signal('');
  note = signal('');
  badField = signal('');
  ref = signal('');
  waiting = signal(false);
  /** One key per attempt: a double tap or a retry can only ever make one booking. */
  private key = crypto.randomUUID();

  festivals = computed(() =>
    this.db.festivals.filter(
      (festival) => festival.status === 'published' && this.openDates(festival.id).length,
    ),
  );
  festival = computed(() => this.festivals().find((festival) => festival.id === this.festivalId()));
  dates = computed(() => this.openDates(this.festivalId()));
  slot = computed(() => this.db.slots.find((slot) => slot.id === this.slotId()));
  maxPeople = computed(() => {
    const slot = this.slot();
    const left = slot ? this.rules.placesLeft(this.db, slot) : 1;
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
      const id = this.id();
      const date = this.dateParam();
      untracked(() => {
        this.chooseFestival(
          id && this.festivals().some((festival) => festival.id === id) ? id : this.nextFestival(),
        );
        if (date && this.dates().includes(date)) this.date.set(date);
      });
    });
  }
  /** The next festival to begin, so the calendar shows at once. One already under way comes last. */
  private nextFestival() {
    const today = this.api.now().slice(0, 10);
    const list = this.festivals();
    return (list.find((festival) => festival.dates[0].date > today) ?? list[0])?.id ?? '';
  }
  private openDates(id: string) {
    return this.rules.bookingDates(this.db, id, this.api.now());
  }
  chooseFestival(id: string) {
    this.festivalId.set(id);
    this.slotId.set('');
    this.date.set(this.openDates(id).length === 1 ? this.openDates(id)[0] : '');
  }
  goTo(step: number, keepError = false) {
    if (!keepError) this.error.set('');
    if (step > 1) this.people.update((people) => Math.min(people, this.maxPeople()));
    this.step.set(step);
    window.scrollTo(0, 0);
    setTimeout(() => this.el.nativeElement.querySelector('h1')?.focus());
  }
  toReview() {
    this.badField.set('');
    try {
      this.rules.checkPerson(this.name(), this.cleanMobile(), this.email().trim());
      this.goTo(3);
    } catch (problem) {
      this.error.set(this.message(problem));
      const code = (problem as { code: string }).code;
      this.badField.set(code === 'bad_name' ? 'name' : code === 'bad_mobile' ? 'mobile' : 'email');
      if (this.badField() !== 'email') document.getElementById(this.badField())?.focus();
    }
  }
  async confirm() {
    const booked = await this.act(() =>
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
    if (booked) {
      this.ref.set(booked.value.ref);
      this.waiting.set(booked.value.status === 'pending');
      this.goTo(4);
      void this.alerts.success(this.t(this.waiting() ? 'doneWait' : 'done'), this.ref());
      return;
    }
    if (this.error() === this.t('e_slot_full') || this.error() === this.t('e_slot_closed')) {
      this.slotId.set('');
      this.goTo(1, true);
    }
  }
}
