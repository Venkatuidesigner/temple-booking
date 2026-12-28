import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Access } from '../core/access';
import type { BookingStatus } from '../core/models';
import { Icon, IconName } from '../shared/icon';
import { Count } from '../shared/motion';
import { Filtered } from './filter';
import { FilterBar } from './filter-bar';

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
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
    confirmed: '#2f7d5c',
    checkedin: 'var(--s1)',
    cancelled: '#a4524c',
    rejected: '#8d8e9e',
  };
  trendTotal = computed(() => sum(this.daily().map((d) => d.n)));
  /** Running total of bookings over the chosen days, drawn in a 100 × 40 box. */
  trend = computed(() => {
    const d = this.daily(),
      total = Math.max(1, this.trendTotal());
    let run = 0;
    const points = d.map((x, k) => {
      run += x.n;
      return `${((k / Math.max(1, d.length - 1)) * 100).toFixed(2)} ${(38 - (run / total) * 34).toFixed(2)}`;
    });
    const line = 'M' + points.join(' L');
    return { line, area: `${line} L100 40 L0 40 Z` };
  });
  byStatus = computed(() =>
    this.statuses.map((status) => ({
      status,
      color: this.colors[status],
      n: this.rows().filter((b) => b.status === status).length,
    })),
  );
  statusRing = computed(() => {
    const total = this.rows().length;
    if (!total) return 'var(--line)';
    let at = 0;
    return `conic-gradient(${this.byStatus()
      .map((s) => {
        const from = at;
        at += (s.n / total) * 100;
        return `${s.color} ${from}% ${at}%`;
      })
      .join(', ')})`;
  });
  /** People who arrived as a share of people booked, in slots that have finished. */
  arrival = computed(() => {
    const booked = sum(this.attend().map((s) => s.n));
    return booked ? Math.round((sum(this.attend().map((s) => s.came)) / booked) * 100) : 0;
  });
  recent = computed(() =>
    [...this.rows()].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6),
  );
  private live = computed(() => this.rows().filter(this.R.isActive));
  private today = this.api.now().slice(0, 10);
  // These two lead to other pages, so they are only listed for people who can open them.
  pending = computed(() =>
    this.access.can('bookings') ? this.rows().filter((b) => b.status === 'pending').length : 0,
  );
  nearly = computed(() =>
    (this.access.can('slots') ? this.slots() : [])
      .filter((s) => this.R.slotState(this.db, s, this.api.now()) === 'open')
      .map((s) => ({
        ...s,
        pct: Math.floor(100 - (this.R.placesLeft(this.db, s) / s.capacity) * 100),
      }))
      .filter((s) => s.pct >= 85),
  );
  kpis = computed((): [string, number][] => {
    const fests = this.db.festivals.filter(
      (f) => !this.festivalFilter() || f.id === this.festivalFilter(),
    );
    return [
      ['k_fest', fests.length],
      [
        'k_active',
        fests.filter((f) => f.status === 'published' && f.dates.some((d) => d.date >= this.today))
          .length,
      ],
      ['k_book', this.live().length],
      ['k_today', this.rows().filter((b) => b.createdAt.startsWith(this.today)).length],
      ['k_dev', new Set(this.live().map((b) => b.mobile)).size],
      [
        'k_left',
        sum(
          this.slots()
            .filter((s) => this.R.slotState(this.db, s, this.api.now()) === 'open')
            .map((s) => this.R.placesLeft(this.db, s)),
        ),
      ],
      ['k_canc', this.rows().filter((b) => b.status === 'cancelled').length],
      ['k_in', sum(this.live().map((b) => b.actual ?? 0))],
    ];
  });
  daily = computed(() => {
    const t0 = Date.parse(this.today + 'T00:00Z'),
      a = Array.from({ length: this.range() }, (_, k) => {
        const date = new Date(t0 - (this.range() - 1 - k) * 864e5).toISOString().slice(0, 10);
        return { date, n: this.rows().filter((b) => b.createdAt.startsWith(date)).length };
      });
    const m = Math.max(1, ...a.map((x) => x.n));
    return a.map((x) => ({ ...x, h: (x.n / m) * 100 }));
  });
  byFest = computed(() => {
    const a = this.db.festivals
      .map((f) => ({
        id: f.id,
        name: this.b(f.name),
        n: sum(
          this.live()
            .filter((b) => b.festivalId === f.id)
            .map((b) => b.people),
        ),
      }))
      .filter((x) => x.n)
      .sort((x, y) => y.n - x.n);
    return a.map((x) => ({ ...x, w: (x.n / a[0].n) * 100 }));
  });
  bySlot = computed(() =>
    this.times()
      .filter((h) => !this.timeFilter() || h === this.timeFilter())
      .map((start) => {
        const s = this.slots().filter((x) => x.start === start),
          ids = new Set(s.map((x) => x.id));
        return {
          start,
          end: s[0]?.end ?? start,
          cap: sum(s.map((x) => x.capacity)),
          n: sum(
            this.live()
              .filter((b) => ids.has(b.slotId))
              .map((b) => b.people),
          ),
        };
      })
      .filter((x) => x.cap),
  );
  attend = computed(() =>
    this.slots()
      .filter((s) => this.R.slotEnd(s) <= this.api.now())
      .map((s) => {
        const r = this.live().filter((b) => b.slotId === s.id);
        return { ...s, n: sum(r.map((b) => b.people)), came: sum(r.map((b) => b.actual ?? 0)) };
      })
      .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)),
  );
  attMax = computed(() => Math.max(1, ...this.attend().map((s) => s.n)));
}
