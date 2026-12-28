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
import { saveFile } from '../core/files';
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
  query = input<string>(undefined, { alias: 'q' });
  private panel = viewChild.required(Drawer);
  q = signal('');
  ref = signal('');
  why = signal('');
  /** The bookings in the order the grid shows them. */
  shown = signal<BookingRow[]>([]);
  peopleN = computed(() => this.shown().reduce((total, booking) => total + booking.people, 0));
  readonly rowKey = (row: BookingRow) => row.ref;

  list = computed<BookingRow[]>(() => {
    const q = this.q().trim().toLowerCase();
    return this.rows()
      .filter(
        (b) =>
          !q ||
          b.ref.toLowerCase().includes(q) ||
          b.mobile.includes(q) ||
          b.name.toLowerCase().includes(q),
      )
      .map((b) => ({ ...b, festival: b.festivalId, start: this.slotOf(b).start }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  });

  columns = computed<ColDef<BookingRow>[]>(() => {
    this.i.lang(); // headings are rebuilt when the language changes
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
        (d) => this.i.shortDate(d),
      ),
      {
        headerName: this.t('time'),
        field: 'start',
        valueFormatter: ({ value }) => this.i.time(value),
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
  cur = computed(() => this.db.bookings.find((b) => b.ref === this.ref()));
  constructor() {
    super();
    effect(() => {
      const s = this.status();
      if (s) this.statusFilter.set(s);
    });
    effect(() => {
      const q = this.query();
      if (q) this.q.set(q);
    });
  }
  /** Counts ignore the status filter itself, so every chip shows what choosing it would list. */
  countOf(s: BookingStatus) {
    const ids = new Set(this.slots().map((x) => x.id));
    return this.db.bookings.filter((b) => ids.has(b.slotId) && b.status === s).length;
  }
  slotOf(b: Booking) {
    return this.db.slots.find((s) => s.id === b.slotId)!;
  }
  open(b: Booking) {
    this.why.set('');
    this.ref.set(b.ref);
    this.panel().open();
  }
  decide(b: Booking, ok: boolean) {
    return this.act(() => this.api.decide(b.ref, ok), this.t('saved'));
  }
  cancel(b: Booking) {
    return this.act(() => this.api.cancel(b.ref, this.why()), this.t('cancelled'));
  }
  again(b: Booking) {
    return this.act(() => this.api.checkIn(b.ref, b.actual ?? b.people, true), this.t('saved'));
  }
  saving = signal(false);
  async csv() {
    this.saving.set(true);
    // A leading = + - @ would run as a formula in Excel, so it is quoted as text.
    const cell = (v: unknown) => {
      const s = String(v ?? '');
      return `"${(/^[=+\-@\t]/.test(s) ? "'" + s : s).replaceAll('"', '""')}"`;
    };
    // The export follows what is on screen, including the sort order.
    const rows = this.shown().map((b) => {
      const s = this.slotOf(b);
      return [
        b.ref,
        b.name,
        b.mobile,
        this.festivalName(b.festivalId),
        b.date,
        `${s.start}-${s.end}`,
        b.people,
        b.status,
        b.actual,
        b.createdAt,
        b.reason,
      ];
    });
    const text = [
      [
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
      ],
      ...rows,
    ]
      .map((r) => r.map(cell).join(','))
      .join('\r\n');
    if (!(await saveFile('bookings.csv', new Blob(['\ufeff' + text], { type: 'text/csv' }))))
      this.toast.show(this.t('cantSave'));
    this.saving.set(false);
  }
}
