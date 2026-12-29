import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { AgGridAngular } from 'ag-grid-angular';
import {
  AllCommunityModule,
  ColDef,
  GridApi,
  GridReadyEvent,
  ModuleRegistry,
  themeQuartz,
} from 'ag-grid-community';
import { I18n } from '../core/i18n';

ModuleRegistry.registerModules([AllCommunityModule]);

/** The grid's own words in Tamil. English is built in. */
const TAMIL: Record<string, string> = {
  noRowsToShow: 'இந்தத் தேர்வுக்குத் தகவல் இல்லை',
  pageSizeSelectorLabel: 'பக்கத்திற்கு:',
  page: 'பக்கம்',
  of: '/',
  to: '-',
};

interface RowAction<T> {
  label: string | ((row: T) => string);
  run: (row: T) => void;
  /** Leave out to show the button on every row. */
  when?: (row: T) => boolean;
}

/** A cell holding one or more small buttons. Text is set with textContent, never as HTML. */
export function actionButtons<T>(actions: RowAction<T>[]) {
  return (params: { data?: T }) => {
    const box = document.createElement('div');
    box.className = 'd-flex gap-2 align-items-center h-100';
    const row = params.data!;
    for (const action of actions) {
      if (action.when && !action.when(row)) continue;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn btn-outline-secondary btn-sm';
      button.textContent = typeof action.label === 'string' ? action.label : action.label(row);
      button.addEventListener('click', () => action.run(row));
      box.append(button);
    }
    return box;
  };
}

/** A column of dates that sorts as dates and shows them in the chosen language. */
export function dateColumn<T>(
  headerName: string,
  iso: (row: T) => string | undefined,
  show: (iso: string) => string,
): ColDef<T> {
  return {
    headerName,
    valueGetter: ({ data }) => {
      const value = data && iso(data);
      if (!value) return null;
      const [year, month, day] = value.slice(0, 10).split('-').map(Number);
      return new Date(year, month - 1, day);
    },
    valueFormatter: ({ data }) => {
      const value = data && iso(data);
      return value ? show(value) : '';
    },
  };
}

/** Every admin list: click a heading to sort, 25 rows to a page. */
@Component({
  selector: 'app-data-grid',
  imports: [AgGridAngular],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './data-grid.html',
  styleUrl: './data-grid.scss',
})
export class DataGrid<T> {
  i18n = inject(I18n);
  rows = input.required<T[]>();
  columns = input.required<ColDef<T>[]>();
  rowKey = input.required<(row: T) => string>();
  /** The rows in the order shown, after sorting. */
  shown = output<T[]>();

  private api?: GridApi<T>;

  readonly tamil = TAMIL;
  readonly theme = themeQuartz.withParams({
    backgroundColor: 'var(--card)',
    foregroundColor: 'var(--ink)',
    borderColor: 'var(--line)',
    headerBackgroundColor: 'var(--tint)',
    headerTextColor: 'var(--ink)',
    headerFontWeight: 600,
    headerFontSize: 13,
    cellHorizontalPadding: 12,
    rowHoverColor: 'color-mix(in srgb, var(--gold) 9%, transparent)',
    rowHeight: 48,
    accentColor: 'var(--accent)',
    fontFamily: 'var(--sans)',
    fontSize: 14,
    // The grid is light-only unless told to follow the page, which the colour tokens rely on.
    browserColorScheme: 'inherit',
    wrapperBorderRadius: 'var(--r-md)',
  });
  readonly defaults: ColDef<T> = {
    sortable: true,
    resizable: true,
    flex: 1,
    minWidth: 90,
    // Long Tamil headings take a second line instead of being cut.
    wrapHeaderText: true,
    autoHeaderHeight: true,
  };
  readonly getRowId = (params: { data: T }) => this.rowKey()(params.data);

  ready(event: GridReadyEvent<T>) {
    this.api = event.api;
    this.emitShown();
  }

  emitShown() {
    if (!this.api) return;
    const rows: T[] = [];
    this.api.forEachNodeAfterFilterAndSort((node) => rows.push(node.data!));
    this.shown.emit(rows);
  }
}
