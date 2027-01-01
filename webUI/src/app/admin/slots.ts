import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Screen } from '../core/base';
import { SelectField, DateField, TextField } from '../shared/forms';
import { LoadingButton } from '../shared/loading-button';
import type { Slot } from '../core/models';
import { STRINGS } from '../core/strings';
import { Icon } from '../shared/icon';
import { Reveal } from '../shared/motion';
import { Drawer } from './drawer';
@Component({
  selector: 'app-admin-slots',
  imports: [FormsModule, Icon, Reveal, TextField, DateField, SelectField, LoadingButton, Drawer],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './slots.html',
})
export class AdminSlots extends Screen {
  festival = input<string>();
  dateParam = input<string>(undefined, { alias: 'date' });
  private slotPanel = viewChild.required<Drawer>('slotPanel');
  private stopPanel = viewChild.required<Drawer>('stopPanel');
  stopping = signal(false);
  festivalId = signal('');
  date = signal('');
  draft = signal<Slot | null>(null);
  isNew = signal(false);
  messageTa = signal('');
  messageEn = signal('');
  chosenFestival = computed(() =>
    this.db.festivals.find((festival) => festival.id === this.festivalId()),
  );
  festivalOptions = computed(() =>
    this.db.festivals.map((festival) => ({
      value: festival.id,
      label: this.localText(festival.name),
    })),
  );
  dateOptions = computed(() =>
    (this.chosenFestival()?.dates ?? []).map((day) => ({
      value: day.date,
      label: this.i18n.date(day.date),
    })),
  );
  day = computed(() => this.chosenFestival()?.dates.find((day) => day.date === this.date()));
  rows = computed(() =>
    this.db.slots
      .filter((slot) => slot.festivalId === this.festivalId() && slot.date === this.date())
      .sort((a, b) => a.start.localeCompare(b.start))
      .map((slot) => ({
        ...slot,
        booked: this.rules.bookedCount(this.db, slot.id),
        state: this.rules.slotState(this.db, slot, this.api.now()),
      })),
  );
  constructor() {
    super();
    effect(() => {
      const festivalId = this.festival();
      const date = this.dateParam();
      untracked(() => {
        this.pickFestival(
          festivalId ??
            this.db.festivals.find((festival) => festival.dates[0].date > this.api.now())?.id ??
            this.db.festivals[0].id,
        );
        if (date) this.date.set(date);
      });
    });
  }
  totals = computed(() => {
    const capacity = this.rows().reduce((total, slot) => total + slot.capacity, 0);
    const booked = this.rows().reduce((total, slot) => total + slot.booked, 0);
    return { capacity, booked, pct: capacity ? (booked / capacity) * 100 : 0 };
  });
  pct(a: number, b: number) {
    return Math.round((a / b) * 100);
  }
  pickFestival(id: string) {
    this.festivalId.set(id);
    this.date.set(this.chosenFestival()?.dates[0]?.date ?? '');
  }
  open(slot?: Slot) {
    this.error.set('');
    this.isNew.set(!slot);
    const last = this.rows().at(-1);
    this.draft.set(
      slot
        ? { ...this.db.slots.find((other) => other.id === slot.id)! }
        : {
            id: 's' + crypto.randomUUID().slice(0, 8),
            festivalId: this.festivalId(),
            date: this.date(),
            start: last?.end ?? '06:00',
            end: last
              ? `${String(Math.min(+last.end.slice(0, 2) + 2, 23)).padStart(2, '0')}:00`
              : '08:00',
            capacity: last?.capacity ?? 100,
            walkInQuota: last?.walkInQuota ?? 20,
            walkIns: 0,
            open: true,
          },
    );
    this.slotPanel().open();
  }
  async save() {
    if (await this.act(() => this.api.saveSlot({ ...this.draft()! }), this.t('saved')))
      this.slotPanel().close();
  }
  async toggle(slot: Slot) {
    const question = this.t('askSlotOff', this.i18n.time(slot.start));
    if (slot.open && !(await this.alerts.confirm(question, this.t('closeSlot')))) return;
    await this.act(() => this.api.setSlotOpen(slot.id, !slot.open), this.t('saved'));
  }
  async toggleDay() {
    const day = this.day()!;
    const question = this.t('askDayOff', this.i18n.shortDate(day.date));
    if (day.open && !(await this.alerts.confirm(question, this.t('closeSlot')))) return;
    await this.act(
      () => this.api.setDayOpen(this.festivalId(), day.date, !day.open),
      this.t('saved'),
    );
  }
  openStop() {
    this.messageTa.set(STRINGS.stopTa[1]);
    this.messageEn.set(STRINGS.stopEn[0]);
    this.error.set('');
    this.stopping.set(true);
    this.stopPanel().open();
  }
  async stopBooking() {
    const stopped = await this.act(
      () =>
        this.api.emergencyStop(this.festivalId(), this.date(), {
          ta: this.messageTa(),
          en: this.messageEn(),
        }),
      this.t('saved'),
    );
    if (stopped) this.stopPanel().close();
  }
}
