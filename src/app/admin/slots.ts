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
  fest = signal('');
  date = signal('');
  draft = signal<Slot | null>(null);
  isNew = signal(false);
  ta = signal('');
  en = signal('');
  f = computed(() => this.db.festivals.find((x) => x.id === this.fest()));
  festivalOptions = computed(() =>
    this.db.festivals.map((x) => ({ value: x.id, label: this.b(x.name) })),
  );
  dateOptions = computed(() =>
    (this.f()?.dates ?? []).map((d) => ({ value: d.date, label: this.i.date(d.date) })),
  );
  day = computed(() => this.f()?.dates.find((d) => d.date === this.date()));
  rows = computed(() =>
    this.db.slots
      .filter((s) => s.festivalId === this.fest() && s.date === this.date())
      .sort((a, b) => a.start.localeCompare(b.start))
      .map((s) => ({
        ...s,
        booked: this.R.bookedCount(this.db, s.id),
        state: this.R.slotState(this.db, s, this.api.now()),
      })),
  );
  constructor() {
    super();
    effect(() => {
      const f = this.festival(),
        d = this.dateParam();
      untracked(() => {
        this.pickFest(
          f ??
            this.db.festivals.find((x) => x.dates[0].date > this.api.now())?.id ??
            this.db.festivals[0].id,
        );
        if (d) this.date.set(d);
      });
    });
  }
  totals = computed(() => {
    const capacity = this.rows().reduce((n, s) => n + s.capacity, 0),
      booked = this.rows().reduce((n, s) => n + s.booked, 0);
    return { capacity, booked, pct: capacity ? (booked / capacity) * 100 : 0 };
  });
  pct(a: number, b: number) {
    return Math.round((a / b) * 100);
  }
  pickFest(id: string) {
    this.fest.set(id);
    this.date.set(this.f()?.dates[0]?.date ?? '');
  }
  open(s?: Slot) {
    this.error.set('');
    this.isNew.set(!s);
    const last = this.rows().at(-1);
    this.draft.set(
      s
        ? { ...this.db.slots.find((x) => x.id === s.id)! }
        : {
            id: 's' + crypto.randomUUID().slice(0, 8),
            festivalId: this.fest(),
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
  async toggle(s: Slot) {
    const question = this.t('askSlotOff', this.i.time(s.start));
    if (s.open && !(await this.alerts.confirm(question, this.t('closeSlot')))) return;
    await this.act(() => this.api.setSlotOpen(s.id, !s.open), this.t('saved'));
  }
  async toggleDay() {
    const f = structuredClone(this.f()!),
      d = f.dates.find((x) => x.date === this.date())!;
    const question = this.t('askDayOff', this.i.shortDate(d.date));
    if (d.open && !(await this.alerts.confirm(question, this.t('closeSlot')))) return;
    d.open = !d.open;
    await this.act(() => this.api.saveFestival(f), this.t('saved'));
  }
  ask() {
    this.ta.set(STRINGS.stopTa[1]);
    this.en.set(STRINGS.stopEn[0]);
    this.error.set('');
    this.stopping.set(true);
    this.stopPanel().open();
  }
  async doStop() {
    const stopped = await this.act(
      () => this.api.emergencyStop(this.fest(), this.date(), { ta: this.ta(), en: this.en() }),
      this.t('saved'),
    );
    if (stopped) this.stopPanel().close();
  }
}
