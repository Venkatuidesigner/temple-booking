import { ChangeDetectionStrategy, Component, computed, effect, input, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Screen } from '../core/base';
import { Calendar } from './calendar';
import { Radio, RadioGroup } from './forms';
import { Icon } from './icon';

/** Choose a date, then a time, of one festival. Used for a new booking and for changing one. */
@Component({
  selector: 'app-slot-picker',
  imports: [FormsModule, Calendar, Icon, Radio, RadioGroup],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './slot-picker.html',
  styles: `
    :host {
      display: grid;
      gap: 20px;
    }
  `,
})
export class SlotPicker extends Screen {
  festivalId = input.required<string>();
  /** Times with fewer places than this cannot be chosen. */
  people = input(1);
  /** The time already booked, when changing a booking. */
  current = input('');
  date = model('');
  slotId = model('');

  constructor() {
    super();
    // Places go quickly when booking opens, so they are counted again before someone chooses.
    effect(() => {
      void this.api.refreshPlaces(this.festivalId());
    });
  }

  private all = computed(() =>
    this.db.slots
      .filter((slot) => slot.festivalId === this.festivalId())
      .sort((a, b) => a.start.localeCompare(b.start))
      .map((slot) => {
        const left = this.rules.placesLeft(this.db, slot);
        const state = this.rules.slotState(this.db, slot, this.api.now());
        const mine = slot.id === this.current();
        return {
          ...slot,
          left,
          state,
          mine,
          free: state === 'open' && !mine && left >= this.people(),
          pct: 100 - (left / slot.capacity) * 100,
        };
      }),
  );
  slots = computed(() => this.all().filter((slot) => slot.date === this.date()));
  days = computed(() =>
    this.rules.bookingDates(this.db, this.festivalId(), this.api.now()).map((date) => {
      const slots = this.all().filter((slot) => slot.date === date);
      const left = slots.filter((slot) => slot.free).reduce((total, slot) => total + slot.left, 0);
      const full = slots.some((slot) => slot.state === 'full' || slot.state === 'open');
      return {
        date,
        off: !left,
        note: left ? this.t('left', left) : this.t(full ? 'full' : 'closed'),
      };
    }),
  );

  pickDate(date: string) {
    this.date.set(date);
    this.slotId.set('');
  }
  note(slot: { mine: boolean; state: string; left: number }) {
    if (slot.mine) return this.t('yourTime');
    return slot.state === 'open' ? this.t('left', slot.left) : this.t(slot.state as 'full');
  }
}
