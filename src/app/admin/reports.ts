import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { ColDef } from 'ag-grid-community';
import { Screen } from '../core/base';
import { saveCsv } from '../core/files';
import type { Booking, Slot } from '../core/models';
import { SelectField } from '../shared/forms';
import { Icon } from '../shared/icon';
import { LoadingButton } from '../shared/loading-button';
import { DataGrid, dateColumn } from './data-grid';

const COUNTS = ['capacity', 'booked', 'arrived', 'noShows', 'walkins', 'cancelled'] as const;
type Count = (typeof COUNTS)[number];
interface ReportRow extends Record<Count, number> {
  slot: Slot;
  /** No-shows are known only once the time has ended. */
  ended: boolean;
}
const CSV_HEADINGS = [
  'Festival',
  'Date',
  'Time',
  'Capacity',
  'Booked',
  'Arrived',
  'No-shows',
  'Walk-ins',
  'Cancelled',
];

/** How each festival went, time by time. Every figure counts people, not bookings. */
@Component({
  selector: 'app-admin-reports',
  imports: [FormsModule, SelectField, Icon, LoadingButton, DataGrid],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './reports.html',
})
export class AdminReports extends Screen {
  readonly counts = COUNTS;
  readonly cards: Count[] = ['booked', 'arrived', 'noShows', 'walkins'];
  readonly rowKey = (row: ReportRow) => row.slot.id;

  festivalId = signal(this.db.festivals[0]?.id ?? '');
  date = signal('');
  saving = signal(false);

  festival = computed(() => this.db.festivals.find((f) => f.id === this.festivalId()));
  festivals = computed(() =>
    this.db.festivals.map((f) => ({ value: f.id, label: this.b(f.name) })),
  );
  private slots = computed(() =>
    this.db.slots
      .filter((s) => s.festivalId === this.festivalId())
      .sort((a, b) => this.R.slotStart(a).localeCompare(this.R.slotStart(b))),
  );
  dates = computed(() => [
    { value: '', label: this.t('all') },
    ...[...new Set(this.slots().map((s) => s.date))].map((date) => ({
      value: date,
      label: this.i.date(date),
    })),
  ]);

  rows = computed<ReportRow[]>(() =>
    this.slots()
      .filter((s) => !this.date() || s.date === this.date())
      .map((slot) => this.rowOf(slot)),
  );
  totals = computed(() => {
    const total = (key: Count) => this.rows().reduce((n, row) => n + row[key], 0);
    return Object.fromEntries(COUNTS.map((key) => [key, total(key)])) as Record<Count, number>;
  });
  columns = computed<ColDef<ReportRow>[]>(() => [
    {
      ...dateColumn<ReportRow>(
        this.t('date'),
        (row) => row.slot.date,
        (iso) => this.i.date(iso),
      ),
      minWidth: 210,
    },
    {
      headerName: this.t('time'),
      minWidth: 210,
      valueGetter: ({ data }) => data?.slot.start,
      valueFormatter: ({ data }) => (data ? this.i.slot(data.slot) : ''),
    },
    ...COUNTS.map((key): ColDef<ReportRow> => ({
      headerName: this.t(key === 'cancelled' ? 's_cancelled' : key),
      valueGetter: ({ data }) => data && this.shownCount(data, key),
      minWidth: 110,
    })),
  ]);

  private rowOf(slot: Slot): ReportRow {
    const bookings = this.db.bookings.filter((b) => b.slotId === slot.id);
    const people = (list: Booking[]) => list.reduce((n, b) => n + b.people, 0);
    const arrived = bookings.reduce((n, b) => n + (b.actual ?? 0), 0);
    const expected = bookings.filter((b) => b.status === 'confirmed' || b.status === 'checkedin');
    const ended = this.R.slotEnd(slot) <= this.api.now();
    return {
      slot,
      ended,
      capacity: slot.capacity,
      booked: this.R.bookedCount(this.db, slot.id),
      arrived,
      noShows: ended ? people(expected) - arrived : 0,
      walkins: slot.walkIns,
      cancelled: people(bookings.filter((b) => b.status === 'cancelled')),
    };
  }
  shownCount(row: ReportRow, key: Count): number | string {
    return key === 'noShows' && !row.ended ? '–' : row[key];
  }

  pickFestival(id: string) {
    this.festivalId.set(id);
    this.date.set('');
  }
  async download() {
    this.saving.set(true);
    const festival = this.festival()!;
    const rows = this.rows().map((row) => [
      festival.name.en,
      row.slot.date,
      `${row.slot.start}-${row.slot.end}`,
      ...COUNTS.map((key) => (key === 'noShows' && !row.ended ? '' : row[key])),
    ]);
    if (!(await saveCsv(`report-${festival.id}.csv`, [CSV_HEADINGS, ...rows])))
      this.toast.show(this.t('cantSave'));
    this.saving.set(false);
  }
  print() {
    window.print();
  }
}
