import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, input, signal, untracked, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Screen } from '../core/base';
import type { Slot } from '../core/models';
import { STRINGS } from '../core/strings';
import { Icon } from '../shared/icon';
import { Reveal } from '../shared/motion';
@Component({
  selector: 'app-admin-slots', imports: [FormsModule, Icon, Reveal], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="head"><h1>{{ t('slots') }}</h1><button class="btn" type="button" [disabled]="!day()" (click)="open()"><app-icon name="plus" />{{ t('addSlot') }}</button></div>
  <div class="filters panel"><label>{{ t('festival') }}<select id="sf" [ngModel]="fest()" (ngModelChange)="pickFest($event)">@for (f of db.festivals; track f.id) { <option [value]="f.id">{{ b(f.name) }}</option> }</select></label>
    <label>{{ t('date') }}<select id="sd" [(ngModel)]="date">@for (d of f()!.dates; track d.date) { <option [value]="d.date">{{ i.date(d.date) }}</option> }</select></label></div>
  @if (day(); as d) { <section class="panel"><div class="head"><h2>{{ i.date(d.date) }}</h2><span class="tag {{ d.open ? 'confirmed' : 'cancelled' }}">{{ d.open ? t('bookable') : t('closed') }}</span>
    <button class="btn line" type="button" [disabled]="busy()" (click)="toggleDay()">{{ t(d.open ? 'closeDay' : 'openDay') }}</button>@if (d.open) { <button class="btn stop" type="button" (click)="ask()">{{ t('stop') }}</button> }</div>
    @if (error() && !draft()) { <p class="err" role="alert">{{ error() }}</p> }
    <div class="daysum"><p><b>{{ totals().booked }}</b> / {{ totals().capacity }} {{ t('booked') }}</p><i class="meter"><i [style.width.%]="totals().pct"></i></i></div>
    <ul class="slotgrid">@for (s of rows(); track s.id; let k = $index) { <li class="slotcard {{ s.state }}" [appReveal]="k">
      <div class="head"><h3><app-icon [name]="s.start < '09:00' ? 'sunrise' : s.start < '17:00' ? 'sun' : 'moon'" />{{ i.slot(s) }}</h3><span class="tag {{ s.state === 'open' ? 'confirmed' : s.state === 'full' ? 'pending' : 'cancelled' }}">{{ t(s.state) }}</span></div>
      <div class="gauge"><div class="donut" [style.background]="'conic-gradient(var(--s1) ' + s.booked / s.capacity * 100 + '%, color-mix(in srgb, var(--s1) 14%, transparent) 0)'"><b>{{ pct(s.booked, s.capacity) }}%</b></div>
        <dl><div><dt>{{ t('booked') }}</dt><dd>{{ s.booked }}</dd></div><div><dt>{{ t('capacity') }}</dt><dd>{{ s.capacity }}</dd></div><div><dt>{{ t('leftH') }}</dt><dd>{{ s.capacity - s.booked }}</dd></div><div><dt>{{ t('walkins') }}</dt><dd>{{ s.walkIns }} / {{ s.walkInQuota }}</dd></div></dl></div>
      <div class="row"><button class="btn line" type="button" (click)="open(s)"><app-icon name="edit" />{{ t('edit') }}</button><button class="btn line" type="button" [disabled]="busy()" (click)="toggle(s)">{{ t(s.open ? 'closeSlot' : 'reopen') }}</button></div>
    </li> } @empty { <li class="empty"><app-icon name="clock" />{{ t('noData') }}</li> }</ul></section> }
  <dialog #dlg (close)="draft.set(null); error.set('')">@if (draft(); as s) { <form novalidate (ngSubmit)="save()"><h2>{{ t(isNew() ? 'addSlot' : 'editSlot') }}</h2><p class="sub">{{ i.date(date()) }}</p>
    <div class="grid2"><label>{{ t('from') }}<input type="time" id="s1" name="s1" [(ngModel)]="s.start"></label><label>{{ t('to') }}<input type="time" id="s2" name="s2" [(ngModel)]="s.end"></label><label>{{ t('capacity') }}<input type="number" min="1" id="s3" name="s3" [(ngModel)]="s.capacity"></label><label>{{ t('quota') }}<input type="number" min="0" id="s4" name="s4" [(ngModel)]="s.walkInQuota"></label></div>
    @if (error()) { <p class="err" role="alert">{{ error() }}</p> }<div class="row"><button class="btn" [disabled]="busy()">{{ t('save') }}</button><button class="btn line" type="button" (click)="dlg.close()">{{ t('close') }}</button></div></form> }</dialog>
  <dialog #stop><h2>{{ t('stop') }}</h2><p>{{ t('stopLine', date() ? i.date(date()) : '') }}</p><label>{{ t('textTa') }}<textarea id="e1" rows="2" [(ngModel)]="ta"></textarea></label><label>{{ t('textEn') }}<textarea id="e2" rows="2" [(ngModel)]="en"></textarea></label>
    <div class="row"><button class="btn stop" type="button" [disabled]="busy()" (click)="doStop()">{{ t('stop') }}</button><button class="btn line" type="button" (click)="stop.close()">{{ t('close') }}</button></div></dialog>`,
})
export class AdminSlots extends Screen {
  festival = input<string>(); dateParam = input<string>(undefined, { alias: 'date' });
  dlg = viewChild.required<ElementRef<HTMLDialogElement>>('dlg'); stop = viewChild.required<ElementRef<HTMLDialogElement>>('stop');
  fest = signal(''); date = signal(''); draft = signal<Slot | null>(null); isNew = signal(false); ta = signal(''); en = signal('');
  f = computed(() => this.db.festivals.find(x => x.id === this.fest()));
  day = computed(() => this.f()?.dates.find(d => d.date === this.date()));
  rows = computed(() => this.db.slots.filter(s => s.festivalId === this.fest() && s.date === this.date()).sort((a, b) => a.start.localeCompare(b.start)).map(s => ({ ...s, booked: this.R.bookedCount(this.db, s.id), state: this.R.slotState(this.db, s, this.api.now()) })));
  constructor() { super(); effect(() => { const f = this.festival(), d = this.dateParam(); untracked(() => { this.pickFest(f ?? this.db.festivals.find(x => x.dates[0].date > this.api.now())?.id ?? this.db.festivals[0].id); if (d) this.date.set(d); }); }); }
  totals = computed(() => {
    const capacity = this.rows().reduce((n, s) => n + s.capacity, 0), booked = this.rows().reduce((n, s) => n + s.booked, 0);
    return { capacity, booked, pct: capacity ? booked / capacity * 100 : 0 };
  });
  pct(a: number, b: number) { return Math.round(a / b * 100); }
  pickFest(id: string) { this.fest.set(id); this.date.set(this.f()?.dates[0]?.date ?? ''); }
  open(s?: Slot) {
    this.error.set(''); this.isNew.set(!s); const last = this.rows().at(-1);
    this.draft.set(s ? { ...this.db.slots.find(x => x.id === s.id)! } : { id: 's' + crypto.randomUUID().slice(0, 8), festivalId: this.fest(), date: this.date(), start: last?.end ?? '06:00', end: last ? `${String(Math.min(+last.end.slice(0, 2) + 2, 23)).padStart(2, '0')}:00` : '08:00', capacity: last?.capacity ?? 100, walkInQuota: last?.walkInQuota ?? 20, walkIns: 0, open: true });
    this.dlg().nativeElement.showModal();
  }
  async save() { if (await this.act(() => this.api.saveSlot({ ...this.draft()! }), this.t('saved'))) this.dlg().nativeElement.close(); }
  toggle(s: Slot) { return this.act(() => this.api.setSlotOpen(s.id, !s.open), this.t('saved')); }
  toggleDay() { const f = structuredClone(this.f()!), d = f.dates.find(x => x.date === this.date())!; d.open = !d.open; return this.act(() => this.api.saveFestival(f), this.t('saved')); }
  ask() { this.ta.set(STRINGS.stopTa[1]); this.en.set(STRINGS.stopEn[0]); this.stop().nativeElement.showModal(); }
  async doStop() { await this.act(() => this.api.emergencyStop(this.fest(), this.date(), { ta: this.ta(), en: this.en() }), this.t('saved')); this.stop().nativeElement.close(); }
}
