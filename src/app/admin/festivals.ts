import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import type { ColDef } from 'ag-grid-community';
import { Access } from '../core/access';
import { Screen } from '../core/base';
import { Checkbox, DateField, Radio, RadioGroup, TextField } from '../shared/forms';
import { LoadingButton } from '../shared/loading-button';
import type { Bi, Festival } from '../core/models';
import { Art } from '../shared/art';
import { Icon } from '../shared/icon';
import { Drawer } from './drawer';
import { ListFilter } from './list-filter';
import { DataGrid, actionButtons, dateColumn } from './data-grid';
type FestivalRow = Festival & {
  first?: string;
  last?: string;
  openDays: number;
  capacity: number;
  booked: number;
  filled: number;
};

@Component({
  selector: 'app-admin-festivals',
  imports: [
    FormsModule,
    Art,
    Icon,
    DataGrid,
    TextField,
    DateField,
    Checkbox,
    Radio,
    RadioGroup,
    LoadingButton,
    Drawer,
    ListFilter,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './festivals.html',
})
export class AdminFestivals extends Screen {
  private panel = viewChild.required(Drawer);
  private router = inject(Router);
  private access = inject(Access);
  readonly rowKey = (row: FestivalRow) => row.id;

  rows = computed<FestivalRow[]>(() =>
    this.db.festivals.map((festival) => {
      const { capacity, booked, pct } = this.stats(festival.id);
      const dates = festival.dates.map((d) => d.date).sort();
      return {
        ...festival,
        first: dates[0],
        last: dates[dates.length - 1],
        openDays: festival.dates.filter((d) => d.open).length,
        capacity,
        booked,
        filled: Math.round(pct),
      };
    }),
  );

  nameFilter = signal('');
  statusFilter = signal('');
  /** Off: festivals whose last day has passed are left out. */
  showAll = signal(false);
  statusChoices = computed(() => [
    { value: '', label: this.t('all') },
    { value: 'published', label: this.t('published') },
    { value: 'draft', label: this.t('draft') },
  ]);
  shown = computed(() => {
    const name = this.nameFilter().trim().toLowerCase();
    const status = this.statusFilter();
    const today = this.api.now().slice(0, 10);
    return this.rows().filter(
      (row) =>
        (this.showAll() || !row.last || row.last >= today) &&
        (!status || row.status === status) &&
        (row.name.en.toLowerCase().includes(name) || row.name.ta.includes(name)),
    );
  });

  columns = computed<ColDef<FestivalRow>[]>(() => {
    this.i.lang(); // headings are rebuilt when the language changes
    const number = { minWidth: 100 };
    const date = (title: string, pick: (row: FestivalRow) => string | undefined) => ({
      ...dateColumn<FestivalRow>(title, pick, (d) => this.i.shortDate(d)),
      minWidth: 100,
    });
    return [
      {
        colId: 'name',
        headerName: this.t('festival'),
        valueGetter: ({ data }) => data && this.b(data.name),
        minWidth: 180,
        flex: 2,
      },
      {
        colId: 'status',
        headerName: this.t('status'),
        valueGetter: ({ data }) => data && this.t(data.status),
        minWidth: 180,
      },
      date(this.t('from'), (row) => row.first),
      date(this.t('to'), (row) => row.last),
      { headerName: this.t('bookable'), field: 'openDays', ...number, minWidth: 120 },
      { headerName: this.t('booked'), field: 'booked', ...number },
      { headerName: this.t('capacity'), field: 'capacity', ...number, minWidth: 110 },
      {
        headerName: '%',
        field: 'filled',
        ...number,
        minWidth: 80,
        valueFormatter: ({ value }) => `${value}%`,
      },
      {
        colId: 'actions',
        headerName: '',
        sortable: false,
        flex: 0,
        // The Tamil words on the two buttons are longer.
        width: this.i.lang() === 'ta' ? 230 : 150,
        pinned: window.innerWidth > 900 ? 'right' : null,
        cellRenderer: actionButtons<FestivalRow>([
          { label: this.t('edit'), run: (row) => this.open(this.find(row.id)) },
          {
            label: this.t('slots'),
            when: () => this.access.can('slots'),
            run: (row) =>
              this.router.navigate(['/admin/slots'], { queryParams: { festival: row.id } }),
          },
        ]),
      },
    ];
  });

  private find(id: string) {
    return this.db.festivals.find((festival) => festival.id === id);
  }

  /** People booked against online capacity across the festival's slots. */
  stats(id: string) {
    const s = this.db.slots.filter((x) => x.festivalId === id),
      capacity = s.reduce((n, x) => n + x.capacity, 0),
      booked = s.reduce((n, x) => n + this.R.bookedCount(this.db, x.id), 0);
    return { capacity, booked, pct: capacity ? (booked / capacity) * 100 : 0 };
  }
  d = signal<Festival | null>(null);
  isNew = signal(false);
  actTa = '';
  actEn = '';
  open(f?: Festival) {
    const e = (): Bi => ({ ta: '', en: '' });
    this.isNew.set(!f);
    this.error.set('');
    const c: Festival = f
      ? structuredClone(f)
      : {
          id: 'f' + crypto.randomUUID().slice(0, 8),
          art: this.db.pictures[0]?.id ?? '',
          status: 'draft',
          needsApproval: false,
          name: e(),
          desc: e(),
          activities: [],
          instructions: e(),
          dates: [{ date: '', open: false, closesAt: '' }],
        };
    this.actTa = c.activities.map((a) => a.ta).join('\n');
    this.actEn = c.activities.map((a) => a.en).join('\n');
    this.d.set(c);
    this.panel().open();
  }
  /** The dates of the other rows; the picker does not offer them again. */
  otherDates(festival: Festival, index: number) {
    return festival.dates
      .filter((_, k) => k !== index)
      .map((day) => day.date)
      .join(' ');
  }
  isRepeated(festival: Festival, index: number) {
    const { date } = festival.dates[index];
    return !!date && festival.dates.findIndex((day) => day.date === date) < index;
  }
  async save() {
    const f = this.d()!,
      lines = (s: string) =>
        s
          .split('\n')
          .map((x) => x.trim())
          .filter(Boolean),
      ta = lines(this.actTa),
      en = lines(this.actEn);
    if (f.dates.some((x) => !x.date || !x.closesAt) || ta.length !== en.length) {
      this.error.set(this.t('e_required'));
      return;
    }
    const repeated = f.dates.findIndex((_, k) => this.isRepeated(f, k));
    if (repeated >= 0) {
      this.error.set(this.t('dateTaken'));
      document.getElementById(`da${repeated}`)?.focus();
      return;
    }
    f.activities = ta.map((x, k) => ({ ta: x, en: en[k] }));
    if (await this.act(() => this.api.saveFestival(structuredClone(f)), this.t('saved')))
      this.panel().close();
  }
}
