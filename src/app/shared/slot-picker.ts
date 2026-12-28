import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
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

  private all = computed(() =>
    this.db.slots
      .filter((s) => s.festivalId === this.festivalId())
      .sort((a, b) => a.start.localeCompare(b.start))
      .map((s) => {
        const left = this.rules.placesLeft(this.db, s);
        const state = this.rules.slotState(this.db, s, this.api.now());
        const mine = s.id === this.current();
        return {
          ...s,
          left,
          state,
          mine,
          free: state === 'open' && !mine && left >= this.people(),
          pct: 100 - (left / s.capacity) * 100,
        };
      }),
  );
  slots = computed(() => this.all().filter((s) => s.date === this.date()));
  days = computed(() =>
    this.rules.bookingDates(this.db, this.festivalId(), this.api.now()).map((date) => {
      const slots = this.all().filter((s) => s.date === date);
      const left = slots.filter((s) => s.free).reduce((n, s) => n + s.left, 0);
      const full = slots.some((s) => s.state === 'full' || s.state === 'open');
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
  note(s: { mine: boolean; state: string; left: number }) {
    if (s.mine) return this.t('yourTime');
    return s.state === 'open' ? this.t('left', s.left) : this.t(s.state as 'full');
  }
}
