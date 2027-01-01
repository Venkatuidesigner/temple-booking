import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { ColDef } from 'ag-grid-community';
import { Screen } from '../core/base';
import { saveCsv } from '../core/files';
import type { Booking, Slot } from '../core/models';
import { SelectField } from '../shared/forms';
import { Icon } from '../shared/icon';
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
  imports: [FormsModule, SelectField, Icon, DataGrid],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './reports.html',
})
export class AdminReports extends Screen {
  readonly counts = COUNTS;
  readonly cards: Count[] = ['booked', 'arrived', 'noShows', 'walkins'];
  readonly rowKey = (row: ReportRow) => row.slot.id;

  festivalId = signal(this.db.festivals[0]?.id ?? '');
  date = signal('');

  festival = computed(() =>
    this.db.festivals.find((festival) => festival.id === this.festivalId()),
  );
  festivals = computed(() =>
    this.db.festivals.map((festival) => ({
      value: festival.id,
      label: this.localText(festival.name),
    })),
  );
  private slots = computed(() =>
    this.db.slots
      .filter((slot) => slot.festivalId === this.festivalId())
      .sort((a, b) => this.rules.slotStart(a).localeCompare(this.rules.slotStart(b))),
  );
  dates = computed(() => [
    { value: '', label: this.t('all') },
    ...[...new Set(this.slots().map((slot) => slot.date))].map((date) => ({
      value: date,
      label: this.i18n.date(date),
    })),
  ]);

  rows = computed<ReportRow[]>(() =>
    this.slots()
      .filter((slot) => !this.date() || slot.date === this.date())
      .map((slot) => this.rowOf(slot)),
  );
  totals = computed(() => {
    const total = (key: Count) => this.rows().reduce((total, row) => total + row[key], 0);
    return Object.fromEntries(COUNTS.map((key) => [key, total(key)])) as Record<Count, number>;
  });
  columns = computed<ColDef<ReportRow>[]>(() => [
    {
      ...dateColumn<ReportRow>(
        this.t('date'),
        (row) => row.slot.date,
        (iso) => this.i18n.date(iso),
      ),
      minWidth: 210,
    },
    {
      headerName: this.t('time'),
      minWidth: 210,
      valueGetter: ({ data }) => data?.slot.start,
      valueFormatter: ({ data }) => (data ? this.i18n.slot(data.slot) : ''),
    },
    ...COUNTS.map((key): ColDef<ReportRow> => ({
      headerName: this.t(key === 'cancelled' ? 's_cancelled' : key),
      valueGetter: ({ data }) => data && this.shownCount(data, key),
      minWidth: 110,
    })),
  ]);

  private rowOf(slot: Slot): ReportRow {
    const bookings = this.db.bookings.filter((booking) => booking.slotId === slot.id);
    const people = (list: Booking[]) => list.reduce((total, b) => total + b.people, 0);
    const arrived = bookings.reduce((total, b) => total + (b.actual ?? 0), 0);
    const expected = bookings.filter(
      (booking) => booking.status === 'confirmed' || booking.status === 'checkedin',
    );
    const ended = this.rules.slotEnd(slot) <= this.api.now();
    return {
      slot,
      ended,
      capacity: slot.capacity,
      booked: this.rules.bookedCount(this.db, slot.id),
      arrived,
      noShows: ended ? people(expected) - arrived : 0,
      walkins: slot.walkIns,
      cancelled: people(bookings.filter((booking) => booking.status === 'cancelled')),
    };
  }
  shownCount(row: ReportRow, key: Count): number | string {
    return key === 'noShows' && !row.ended ? '–' : row[key];
  }

  pickFestival(id: string) {
    this.festivalId.set(id);
    this.date.set('');
  }
  download() {
    const festival = this.festival()!;
    const rows = this.rows().map((row) => [
      festival.name.en,
      row.slot.date,
      `${row.slot.start}-${row.slot.end}`,
      ...COUNTS.map((key) => (key === 'noShows' && !row.ended ? '' : row[key])),
    ]);
    saveCsv(`report-${festival.id}.csv`, [CSV_HEADINGS, ...rows]);
  }
  print() {
    window.print();
  }
}
