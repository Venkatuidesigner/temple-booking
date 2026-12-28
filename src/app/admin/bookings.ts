import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, input, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { saveFile } from '../core/files';
import type { Key } from '../core/strings';
import type { Booking, BookingStatus } from '../core/models';
import { Icon } from '../shared/icon';
import { FILTERS, Filtered } from './filter';
const SIZE = 25;
type SortKey = 'createdAt' | 'ref' | 'name' | 'mobile' | 'festivalId' | 'date' | 'people' | 'status';
@Component({
  selector: 'app-admin-bookings', imports: [FormsModule, Icon], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="head"><h1>{{ t('bookings') }}</h1><button class="btn line" type="button" (click)="csv()"><app-icon name="download" />{{ t('exportCsv') }}</button></div>
  <div class="statuschips" role="group" [attr.aria-label]="t('status')">
    <button type="button" [class.on]="!fStatus()" [attr.aria-pressed]="!fStatus()" (click)="fStatus.set('')">{{ t('all') }}</button>
    @for (s of statuses; track s) { <button type="button" [class.on]="fStatus() === s" [attr.aria-pressed]="fStatus() === s" (click)="fStatus.set(s)">{{ t($any('s_' + s)) }}<b>{{ countOf(s) }}</b></button> }
  </div>
  <div class="panel"><label class="searchbox">{{ t('search') }}<span><app-icon name="search" /><input id="q" type="search" [(ngModel)]="q"></span></label>${FILTERS}</div>
  <p class="sub" role="status">{{ t('found', list().length, peopleN()) }}</p>
  <label class="sortpick">{{ t('sortBy') }}<select id="sort" [ngModel]="sortKey()" (ngModelChange)="sortKey.set($event); up.set(true); page.set(0)"><option value="createdAt">{{ t('made') }}</option>@for (c of columns; track c[0]) { <option [value]="c[0]">{{ t(c[1]) }}</option> }</select></label>
  <div class="panel flush tablewrap"><table class="stack"><thead><tr>@for (c of columns; track c[0]) { <th [class.n]="c[0] === 'people'" [attr.aria-sort]="sortKey() === c[0] ? (up() ? 'ascending' : 'descending') : null"><button type="button" [class.on]="sortKey() === c[0]" [class.desc]="sortKey() === c[0] && !up()" (click)="sortBy(c[0])">{{ t(c[1]) }}<app-icon [name]="sortKey() === c[0] ? 'down' : 'sort'" /></button></th> }<th></th></tr></thead><tbody>
    @for (x of view(); track x.ref) { <tr><td class="mono" [attr.data-label]="t('ref')">{{ x.ref }}</td><td [attr.data-label]="t('name')"><span class="person"><span class="avatar">{{ x.name.charAt(0) }}</span>{{ x.name }}</span></td><td class="mono" [attr.data-label]="t('mobile')">{{ x.mobile }}</td><td [attr.data-label]="t('festival')">{{ festName(x.festivalId) }}</td><td [attr.data-label]="t('time')">{{ i.shortDate(x.date) }}, {{ i.time(slotOf(x).start) }}</td><td class="n" [attr.data-label]="t('count')">{{ x.people }}</td><td [attr.data-label]="t('status')"><span class="tag {{ x.status }}">{{ t($any('s_' + x.status)) }}</span></td><td class="acts"><button class="btn line" type="button" (click)="open(x)">{{ t('view') }}</button></td></tr> } @empty { <tr><td colspan="8"><div class="empty"><app-icon name="search" />{{ t('noData') }}@if (q()) { <button class="btn line" type="button" (click)="q.set('')">{{ t('clearSearch') }}</button> }</div></td></tr> }</tbody></table></div>
  <div class="row pager"><button class="btn line" type="button" [disabled]="pg() === 0" (click)="page.set(pg() - 1)">{{ t('prev') }}</button><span>{{ t('page', pg() + 1, pages()) }}</span><button class="btn line" type="button" [disabled]="pg() + 1 >= pages()" (click)="page.set(pg() + 1)">{{ t('nextPg') }}</button></div>
  <dialog #dlg (close)="ref.set(''); error.set('')">@if (cur(); as x) { <h2>{{ x.ref }}</h2><p><span class="tag {{ x.status }}">{{ t($any('s_' + x.status)) }}</span></p>
    <dl class="facts"><div><dt>{{ t('name') }}</dt><dd>{{ x.name }}</dd></div><div><dt>{{ t('mobile') }}</dt><dd>{{ x.mobile }}</dd></div>@if (x.email) { <div><dt>{{ t('email') }}</dt><dd>{{ x.email }}</dd></div> }<div><dt>{{ t('festival') }}</dt><dd>{{ festName(x.festivalId) }}, {{ i.date(x.date) }}, {{ i.slot(slotOf(x)) }}</dd></div><div><dt>{{ t('count') }}</dt><dd>{{ i.people(x.people) }}@if (x.assist) { , {{ t('needsHelp') }} }</dd></div><div><dt>{{ t('made') }}</dt><dd>{{ i.dateTime(x.createdAt) }}</dd></div>
      @if (x.checkedInAt) { <div><dt>{{ t('checkedAt') }}</dt><dd>{{ i.dateTime(x.checkedInAt) }}, {{ i.people(x.actual!) }}</dd></div> }@if (x.note) { <div><dt>{{ t('note') }}</dt><dd>{{ x.note }}</dd></div> }@if (x.reason) { <div><dt>{{ t('reason') }}</dt><dd>{{ x.reason }}</dd></div> }</dl>
    @if (x.status === 'pending') { <div class="row"><button class="btn" type="button" [disabled]="busy()" (click)="decide(x, true)">{{ t('approve') }}</button><button class="btn line" type="button" [disabled]="busy()" (click)="decide(x, false)">{{ t('reject') }}</button></div> }
    @if (x.status === 'checkedin') { <button class="btn line" type="button" [disabled]="busy()" (click)="again(x)">{{ t('again') }}</button> }
    @if (x.status === 'pending' || x.status === 'confirmed') { <label>{{ t('reason') }}<input id="why" [(ngModel)]="why"></label> }
    @if (error()) { <p class="err" role="alert">{{ error() }}</p> }
    <div class="row">@if (x.status === 'pending' || x.status === 'confirmed') { <button class="btn stop" type="button" [disabled]="busy()" (click)="cancel(x)">{{ t('cancelBk') }}</button> }<button class="btn line" type="button" (click)="dlg.close()">{{ t('close') }}</button></div> }</dialog>`,
})
export class AdminBookings extends Filtered {
  status = input<BookingStatus>(); query = input<string>(undefined, { alias: 'q' }); dlg = viewChild.required<ElementRef<HTMLDialogElement>>('dlg');
  q = signal(''); page = signal(0); ref = signal(''); why = signal('');
  sortKey = signal<SortKey>('createdAt'); up = signal(false);
  readonly columns: [SortKey, Key][] = [['ref', 'ref'], ['name', 'name'], ['mobile', 'mobile'], ['festivalId', 'festival'], ['date', 'time'], ['people', 'count'], ['status', 'status']];
  list = computed(() => { const q = this.q().trim().toLowerCase(); return this.rows().filter(b => !q || b.ref.toLowerCase().includes(q) || b.mobile.includes(q) || b.name.toLowerCase().includes(q)).sort((a, b) => (this.up() ? 1 : -1) * this.compare(a, b)); });
  peopleN = computed(() => this.list().reduce((n, b) => n + b.people, 0));
  pages = computed(() => Math.max(1, Math.ceil(this.list().length / SIZE)));
  pg = computed(() => Math.min(this.page(), this.pages() - 1));
  view = computed(() => this.list().slice(this.pg() * SIZE, (this.pg() + 1) * SIZE));
  cur = computed(() => this.db.bookings.find(b => b.ref === this.ref()));
  constructor() {
    super();
    effect(() => { const s = this.status(); if (s) this.fStatus.set(s); });
    effect(() => { const q = this.query(); if (q) { this.q.set(q); this.page.set(0); } });
  }
  sortBy(key: SortKey) { if (this.sortKey() === key) this.up.update(v => !v); else { this.sortKey.set(key); this.up.set(true); } this.page.set(0); }
  private compare(a: Booking, b: Booking) {
    const k = this.sortKey();
    if (k === 'people') return a.people - b.people;
    if (k === 'festivalId') return this.festName(a.festivalId).localeCompare(this.festName(b.festivalId));
    if (k === 'date') return (a.date + this.slotOf(a).start).localeCompare(b.date + this.slotOf(b).start);
    return a[k].localeCompare(b[k]);
  }
  /** Counts ignore the status filter itself, so every chip shows what choosing it would list. */
  countOf(s: BookingStatus) { const ids = new Set(this.slots().map(x => x.id)); return this.db.bookings.filter(b => ids.has(b.slotId) && b.status === s).length; }
  slotOf(b: Booking) { return this.db.slots.find(s => s.id === b.slotId)!; }
  open(b: Booking) { this.why.set(''); this.ref.set(b.ref); this.dlg().nativeElement.showModal(); }
  decide(b: Booking, ok: boolean) { return this.act(() => this.api.decide(b.ref, ok), this.t('saved')); }
  cancel(b: Booking) { return this.act(() => this.api.cancel(b.ref, this.why()), this.t('cancelled')); }
  again(b: Booking) { return this.act(() => this.api.checkIn(b.ref, b.actual ?? b.people, true), this.t('saved')); }
  async csv() {
    // A leading = + - @ would run as a formula in Excel, so it is quoted as text.
    const cell = (v: unknown) => { const s = String(v ?? ''); return `"${(/^[=+\-@\t]/.test(s) ? "'" + s : s).replaceAll('"', '""')}"`; };
    const rows = this.list().map(b => { const s = this.slotOf(b); return [b.ref, b.name, b.mobile, this.festName(b.festivalId), b.date, `${s.start}-${s.end}`, b.people, b.status, b.actual, b.createdAt, b.reason]; });
    const text = [['Booking number', 'Name', 'Mobile', 'Festival', 'Date', 'Slot', 'People', 'Status', 'Arrived', 'Booked at', 'Cancel reason'], ...rows].map(r => r.map(cell).join(',')).join('\r\n');
    if (!(await saveFile('bookings.csv', new Blob(['\ufeff' + text], { type: 'text/csv' })))) this.toast.show(this.t('cantSave'));
  }
}
