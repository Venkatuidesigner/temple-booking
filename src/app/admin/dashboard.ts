import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Access } from '../core/access';
import type { Booking, BookingStatus } from '../core/models';
import type { Key } from '../core/strings';
import { Icon, IconName } from '../shared/icon';
import { Count } from '../shared/motion';
import { Filtered } from './filter';
import { FilterBar } from './filter-bar';

const sum = (numbers: number[]) => numbers.reduce((total, n) => total + n, 0);
const peopleIn = (bookings: Booking[]) => sum(bookings.map((b) => b.people));

@Component({
  selector: 'app-dashboard',
  imports: [FormsModule, RouterLink, Icon, Count, FilterBar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard.html',
})
export class Dashboard extends Filtered {
  access = inject(Access);
  range = signal(14);
  readonly ranges = [
    [7, 'days7'],
    [14, 'days14'],
    [30, 'days30'],
  ] as const;
  readonly kpiIcon: Record<string, IconName> = {
    k_fest: 'festival',
    k_active: 'calendar',
    k_book: 'ticket',
    k_today: 'plus',
    k_dev: 'users',
    k_left: 'grid',
    k_canc: 'cross',
    k_in: 'check',
  };
  private readonly colors: Record<BookingStatus, string> = {
    pending: 'var(--s2)',
    confirmed: '#4c8a5e',
    checkedin: 'var(--s1)',
    cancelled: '#c98b6b',
    rejected: '#b5a48e',
  };
  trendTotal = computed(() => sum(this.daily().map((day) => day.count)));
  /** Running total of bookings over the chosen days, drawn in a 100 × 40 box. */
  trend = computed(() => {
    const days = this.daily();
    const total = Math.max(1, this.trendTotal());
    let soFar = 0;
    const points = days.map((day, k) => {
      soFar += day.count;
      const x = (k / Math.max(1, days.length - 1)) * 100;
      const y = 38 - (soFar / total) * 34;
      return `${x.toFixed(2)} ${y.toFixed(2)}`;
    });
    const line = 'M' + points.join(' L');
    return { line, area: `${line} L100 40 L0 40 Z` };
  });
  byStatus = computed(() =>
    this.statuses.map((status) => ({
      status,
      color: this.colors[status],
      count: this.rows().filter((b) => b.status === status).length,
    })),
  );
  statusRing = computed(() => {
    const total = this.rows().length;
    if (!total) return 'var(--line)';
    let at = 0;
    return `conic-gradient(${this.byStatus()
      .map((s) => {
        const from = at;
        at += (s.count / total) * 100;
        return `${s.color} ${from}% ${at}%`;
      })
      .join(', ')})`;
  });
  /** People who arrived as a share of people booked, in slots that have finished. */
  arrival = computed(() => {
    const booked = sum(this.finishedSlots().map((slot) => slot.people));
    return booked
      ? Math.round((sum(this.finishedSlots().map((slot) => slot.came)) / booked) * 100)
      : 0;
  });
  recent = computed(() =>
    [...this.rows()].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6),
  );
  private live = computed(() => this.rows().filter(this.rules.isActive));
  private today = this.api.now().slice(0, 10);
  // These two lead to other pages, so they are only listed for people who can open them.
  pending = computed(() =>
    this.access.can('bookings') ? this.rows().filter((b) => b.status === 'pending').length : 0,
  );
  nearlyFull = computed(() =>
    (this.access.can('slots') ? this.slots() : [])
      .filter((s) => this.rules.slotState(this.db, s, this.api.now()) === 'open')
      .map((s) => ({
        ...s,
        pct: Math.floor(100 - (this.rules.placesLeft(this.db, s) / s.capacity) * 100),
      }))
      .filter((s) => s.pct >= 85),
  );
  kpis = computed((): { label: Key; count: number }[] => {
    const fests = this.db.festivals.filter(
      (f) => !this.festivalFilter() || f.id === this.festivalFilter(),
    );
    return [
      { label: 'k_fest', count: fests.length },
      {
        label: 'k_active',
        count: fests.filter(
          (f) => f.status === 'published' && f.dates.some((d) => d.date >= this.today),
        ).length,
      },
      { label: 'k_book', count: this.live().length },
      {
        label: 'k_today',
        count: this.rows().filter((b) => b.createdAt.startsWith(this.today)).length,
      },
      { label: 'k_dev', count: new Set(this.live().map((b) => b.mobile)).size },
      {
        label: 'k_left',
        count: sum(
          this.slots()
            .filter((s) => this.rules.slotState(this.db, s, this.api.now()) === 'open')
            .map((s) => this.rules.placesLeft(this.db, s)),
        ),
      },
      { label: 'k_canc', count: this.rows().filter((b) => b.status === 'cancelled').length },
      { label: 'k_in', count: sum(this.live().map((b) => b.actual ?? 0)) },
    ];
  });
  daily = computed(() => {
    const today = Date.parse(this.today + 'T00:00Z');
    const days = Array.from({ length: this.range() }, (_, k) => {
      const daysAgo = this.range() - 1 - k;
      const date = new Date(today - daysAgo * 864e5).toISOString().slice(0, 10);
      return { date, count: this.rows().filter((b) => b.createdAt.startsWith(date)).length };
    });
    const highest = Math.max(1, ...days.map((day) => day.count));
    return days.map((day) => ({ ...day, height: (day.count / highest) * 100 }));
  });
  byFestival = computed(() => {
    const festivals = this.db.festivals
      .map((festival) => ({
        id: festival.id,
        name: this.localText(festival.name),
        people: peopleIn(this.live().filter((b) => b.festivalId === festival.id)),
      }))
      .filter((festival) => festival.people)
      .sort((a, b) => b.people - a.people);
    return festivals.map((festival) => ({
      ...festival,
      width: (festival.people / festivals[0].people) * 100,
    }));
  });
  bySlot = computed(() =>
    this.times()
      .filter((time) => !this.timeFilter() || time === this.timeFilter())
      .map((start) => {
        const slots = this.slots().filter((slot) => slot.start === start);
        const ids = new Set(slots.map((slot) => slot.id));
        return {
          start,
          end: slots[0]?.end ?? start,
          capacity: sum(slots.map((slot) => slot.capacity)),
          people: peopleIn(this.live().filter((b) => ids.has(b.slotId))),
        };
      })
      .filter((row) => row.capacity),
  );
  finishedSlots = computed(() =>
    this.slots()
      .filter((slot) => this.rules.slotEnd(slot) <= this.api.now())
      .map((slot) => {
        const bookings = this.live().filter((b) => b.slotId === slot.id);
        const came = sum(bookings.map((b) => b.actual ?? 0));
        return { ...slot, people: peopleIn(bookings), came };
      })
      .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)),
  );
  mostBooked = computed(() => Math.max(1, ...this.finishedSlots().map((slot) => slot.people)));
}
