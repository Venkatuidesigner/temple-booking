import { Directive, computed, signal } from '@angular/core';
import { Screen } from '../core/base';
import type { Booking, BookingStatus } from '../core/models';

/** Festival, date, slot and status filters shared by the dashboard and the booking list. */
@Directive()
export abstract class Filtered extends Screen {
  fFest = signal(''); fDate = signal(''); fSlot = signal(''); fStatus = signal<BookingStatus | ''>('');
  statuses: BookingStatus[] = ['pending', 'confirmed', 'checkedin', 'cancelled', 'rejected'];
  dates = computed(() => [...new Set(this.db.slots.filter(s => !this.fFest() || s.festivalId === this.fFest()).map(s => s.date))].sort());
  times = computed(() => [...new Set(this.db.slots.filter(s => (!this.fFest() || s.festivalId === this.fFest()) && (!this.fDate() || s.date === this.fDate())).map(s => s.start))].sort());
  slots = computed(() => this.db.slots.filter(s => (!this.fFest() || s.festivalId === this.fFest()) && (!this.fDate() || s.date === this.fDate()) && (!this.fSlot() || s.start === this.fSlot())));
  rows = computed<Booking[]>(() => { const ids = new Set(this.slots().map(s => s.id)); return this.db.bookings.filter(b => ids.has(b.slotId) && (!this.fStatus() || b.status === this.fStatus())); });
  setFest(v: string) { this.fFest.set(v); this.fDate.set(''); this.fSlot.set(''); }
  setDate(v: string) { this.fDate.set(v); this.fSlot.set(''); }
  festName(id: string) { return this.b(this.db.festivals.find(f => f.id === id)!.name); }
}
export const FILTERS = `<div class="filters">
  <label>{{ t('festival') }}<select id="f1" [ngModel]="fFest()" (ngModelChange)="setFest($event)"><option value="">{{ t('all') }}</option>@for (f of db.festivals; track f.id) { <option [value]="f.id">{{ b(f.name) }}</option> }</select></label>
  <label>{{ t('date') }}<select id="f2" [ngModel]="fDate()" (ngModelChange)="setDate($event)"><option value="">{{ t('all') }}</option>@for (d of dates(); track d) { <option [value]="d">{{ i.shortDate(d) }}</option> }</select></label>
  <label>{{ t('time') }}<select id="f3" [(ngModel)]="fSlot"><option value="">{{ t('all') }}</option>@for (d of times(); track d) { <option [value]="d">{{ i.time(d) }}</option> }</select></label>
  <label>{{ t('status') }}<select id="f4" [(ngModel)]="fStatus"><option value="">{{ t('all') }}</option>@for (s of statuses; track s) { <option [value]="s">{{ t($any('s_' + s)) }}</option> }</select></label>
</div>`;
