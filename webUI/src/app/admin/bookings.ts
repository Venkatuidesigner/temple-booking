import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { saveCsv } from '../core/files';
import type { ColDef } from 'ag-grid-community';
import type { Booking, BookingStatus } from '../core/models';
import { Icon } from '../shared/icon';
import { DataGrid, actionButtons, dateColumn } from './data-grid';
import { Drawer } from './drawer';
import { Filtered } from './filter';
import { TextField } from '../shared/forms';
import { LoadingButton } from '../shared/loading-button';
import { FilterBar } from './filter-bar';
type BookingRow = Booking & { festival: string; start: string };
@Component({
  selector: 'app-admin-bookings',
  imports: [FormsModule, Icon, FilterBar, DataGrid, TextField, LoadingButton, Drawer],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './bookings.html',
})
export class AdminBookings extends Filtered {
  status = input<BookingStatus>();
  private panel = viewChild.required(Drawer);
  query = signal('');
  ref = signal('');
  reason = signal('');
  /** The bookings in the order the grid shows them. */
  shown = signal<BookingRow[]>([]);
  peopleCount = computed(() => this.shown().reduce((total, booking) => total + booking.people, 0));
  readonly rowKey = (row: BookingRow) => row.ref;

  list = computed<BookingRow[]>(() => {
    const words = this.query().trim().toLowerCase();
    return this.rows()
      .filter(
        (booking) =>
          !words ||
          booking.ref.toLowerCase().includes(words) ||
          booking.mobile.includes(words) ||
          booking.name.toLowerCase().includes(words),
      )
      .map((booking) => ({
        ...booking,
        festival: booking.festivalId,
        start: this.slotOf(booking).start,
      }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  });

  columns = computed<ColDef<BookingRow>[]>(() => {
    this.i18n.lang(); // headings are rebuilt when the language changes
    return [
      { headerName: this.t('ref'), field: 'ref', minWidth: 140 },
      { headerName: this.t('name'), field: 'name', minWidth: 120 },
      { headerName: this.t('mobile'), field: 'mobile', minWidth: 130 },
      {
        headerName: this.t('festival'),
        valueGetter: ({ data }) => data && this.festivalName(data.festivalId),
        minWidth: 190,
      },
      dateColumn(
        this.t('date'),
        (row) => row.date,
        (date) => this.i18n.shortDate(date),
      ),
      {
        headerName: this.t('time'),
        field: 'start',
        valueFormatter: ({ value }) => this.i18n.time(value),
      },
      {
        headerName: this.t('count'),
        field: 'people',
        minWidth: 90,
      },
      {
        headerName: this.t('status'),
        valueGetter: ({ data }) => data && this.t(`s_${data.status}`),
        cellClass: ({ data }) => `status ${data?.status}`,
        minWidth: 130,
      },
      {
        colId: 'actions',
        headerName: '',
        sortable: false,
        flex: 0,
        width: 90,
        pinned: window.innerWidth > 900 ? 'right' : null,
        cellRenderer: actionButtons<BookingRow>([
          { label: this.t('view'), run: (row) => this.open(row) },
        ]),
      },
    ];
  });
  current = computed(() => this.db.bookings.find((booking) => booking.ref === this.ref()));
  constructor() {
    super();
    effect(() => {
      const status = this.status();
      if (status) this.statusFilter.set(status);
    });
  }
  /** Counts ignore the status filter itself, so every chip shows what choosing it would list. */
  countOf(status: BookingStatus) {
    const ids = new Set(this.slots().map((slot) => slot.id));
    return this.db.bookings.filter(
      (booking) => ids.has(booking.slotId) && booking.status === status,
    ).length;
  }
  slotOf(booking: Booking) {
    return this.db.slots.find((slot) => slot.id === booking.slotId)!;
  }
  open(booking: Booking) {
    this.reason.set('');
    this.ref.set(booking.ref);
    this.panel().open();
  }
  decide(booking: Booking, approve: boolean) {
    return this.act(() => this.api.decide(booking.ref, approve), this.t('saved'));
  }
  cancel(booking: Booking) {
    return this.act(() => this.api.cancel(booking.ref, this.reason()), this.t('cancelled'));
  }
  checkInAgain(booking: Booking) {
    return this.act(
      () => this.api.checkInAgain(booking.ref, booking.actual ?? booking.people),
      this.t('saved'),
    );
  }
  exportCsv() {
    // The export follows what is on screen, including the sort order.
    const rows = this.shown().map((booking) => {
      const slot = this.slotOf(booking);
      return [
        booking.ref,
        booking.name,
        booking.mobile,
        this.festivalName(booking.festivalId),
        booking.date,
        `${slot.start}-${slot.end}`,
        booking.people,
        booking.status,
        booking.actual,
        booking.createdAt,
        booking.reason,
      ];
    });
    const headings = [
      'Booking number',
      'Name',
      'Mobile',
      'Festival',
      'Date',
      'Slot',
      'People',
      'Status',
      'Arrived',
      'Booked at',
      'Cancel reason',
    ];
    saveCsv('bookings.csv', [headings, ...rows]);
  }
}
