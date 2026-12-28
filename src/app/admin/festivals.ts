import { ChangeDetectionStrategy, Component, ElementRef, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Screen } from '../core/base';
import type { Bi, Festival } from '../core/models';
import { Art } from '../shared/art';
import { Icon } from '../shared/icon';
import { Reveal } from '../shared/motion';
@Component({
  selector: 'app-admin-festivals', imports: [FormsModule, RouterLink, Art, Icon, Reveal], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="head"><h1>{{ t('festivals') }}</h1><button class="btn" type="button" (click)="open()"><app-icon name="plus" />{{ t('addFest') }}</button></div>
  <ul class="festgrid">@for (f of db.festivals; track f.id; let k = $index) { <li class="panel festcard" [appReveal]="k">
    <figure><app-art [type]="f.art" /><span class="tag {{ f.status === 'published' ? 'confirmed' : 'pending' }}">{{ t(f.status) }}</span></figure>
    <div class="info">
      <div class="head"><h2>{{ b(f.name) }}</h2><button class="btn line" type="button" (click)="open(f)"><app-icon name="edit" />{{ t('edit') }}</button></div>
      @if (stats(f.id); as st) { <p class="sub">{{ t('seats', st.booked, st.capacity) }}</p><i class="meter"><i [style.width.%]="st.pct"></i></i> }
      <ul class="datechips">@for (d of f.dates; track d.date) { <li><a routerLink="/admin/slots" [queryParams]="{ festival: f.id, date: d.date }" [class.shut]="!d.open"><b>{{ i.shortDate(d.date) }}</b><span>{{ d.open ? t('open') : t('closed') }}</span></a></li> }</ul>
      <div class="rowlinks"><a routerLink="/admin/bookings"><app-icon name="ticket" />{{ t('bookings') }}</a><a routerLink="/admin/notices"><app-icon name="megaphone" />{{ t('notices') }}</a></div>
    </div></li> }</ul>
  <dialog #dlg class="wide">@if (d(); as f) { <form novalidate (ngSubmit)="save()"><h2>{{ t(isNew() ? 'addFest' : 'editFest') }}</h2>
    <fieldset><legend>{{ t('basics') }}</legend>
      <div class="grid2"><label>{{ t('nameTa') }}<input id="nt" name="nt" lang="ta" [(ngModel)]="f.name.ta"></label><label>{{ t('nameEn') }}<input id="ne" name="ne" lang="en" [(ngModel)]="f.name.en"></label></div>
      <p class="sub">{{ t('picture') }}</p>
      <div class="arts" role="radiogroup" [attr.aria-label]="t('picture')">@for (a of arts; track a) { <label><input type="radio" name="ar" [value]="a" [(ngModel)]="f.art"><span><app-art [type]="a" />{{ t($any('a_' + a)) }}</span></label> }</div>
      <div class="grid2"><label class="tick"><input type="checkbox" name="pub" [ngModel]="f.status === 'published'" (ngModelChange)="f.status = $event ? 'published' : 'draft'"><span>{{ t('published') }}</span></label><label class="tick"><input type="checkbox" name="ap" [(ngModel)]="f.needsApproval"><span>{{ t('needsAppr') }}</span></label></div>
    </fieldset>
    <fieldset><legend>{{ t('descriptions') }}</legend><div class="grid2">
      <label>{{ t('descTa') }}<textarea id="dt" name="dt" rows="3" [(ngModel)]="f.desc.ta"></textarea></label><label>{{ t('descEn') }}<textarea id="de" name="de" rows="3" [(ngModel)]="f.desc.en"></textarea></label>
      <label>{{ t('actTa') }}<textarea id="at" name="at" rows="3" [(ngModel)]="actTa"></textarea></label><label>{{ t('actEn') }}<textarea id="ae" name="ae" rows="3" [(ngModel)]="actEn"></textarea></label>
      <label>{{ t('noteTa') }}<textarea id="it" name="it" rows="2" [(ngModel)]="f.instructions.ta"></textarea></label><label>{{ t('noteEn') }}<textarea id="ie" name="ie" rows="2" [(ngModel)]="f.instructions.en"></textarea></label></div></fieldset>
    <h3>{{ t('timings') }}</h3>
    @for (x of f.dates; track $index) { <div class="dline"><label>{{ t('date') }}<input type="date" [name]="'da' + $index" [id]="'da' + $index" [(ngModel)]="x.date"></label><label>{{ t('closesAt') }}<input type="datetime-local" [name]="'cl' + $index" [id]="'cl' + $index" [(ngModel)]="x.closesAt"></label><label class="tick"><input type="checkbox" [name]="'op' + $index" [(ngModel)]="x.open"><span>{{ t('bookable') }}</span></label><button class="btn line" type="button" (click)="f.dates.splice($index, 1)">{{ t('remove') }}</button></div> }
    <button class="btn line" type="button" (click)="f.dates.push({ date: '', open: false, closesAt: '' })">{{ t('addDate') }}</button>
    @if (error()) { <p class="err" role="alert">{{ error() }}</p> }
    <div class="row"><button class="btn" [disabled]="busy()">{{ t('save') }}</button><button class="btn line" type="button" (click)="dlg.close()">{{ t('close') }}</button></div></form> }</dialog>`,
})
export class AdminFestivals extends Screen {
  dlg = viewChild.required<ElementRef<HTMLDialogElement>>('dlg');
  readonly arts: Festival['art'][] = ['gopuram', 'lamp', 'kolam'];
  /** People booked against online capacity across the festival's slots. */
  stats(id: string) {
    const s = this.db.slots.filter(x => x.festivalId === id), capacity = s.reduce((n, x) => n + x.capacity, 0), booked = s.reduce((n, x) => n + this.R.bookedCount(this.db, x.id), 0);
    return { capacity, booked, pct: capacity ? booked / capacity * 100 : 0 };
  }
  d = signal<Festival | null>(null); isNew = signal(false); actTa = ''; actEn = '';
  open(f?: Festival) {
    const e = (): Bi => ({ ta: '', en: '' });
    this.isNew.set(!f); this.error.set('');
    const c: Festival = f ? structuredClone(f) : { id: 'f' + crypto.randomUUID().slice(0, 8), art: 'gopuram', status: 'draft', needsApproval: false, name: e(), desc: e(), activities: [], instructions: e(), dates: [{ date: '', open: false, closesAt: '' }] };
    this.actTa = c.activities.map(a => a.ta).join('\n'); this.actEn = c.activities.map(a => a.en).join('\n');
    this.d.set(c); this.dlg().nativeElement.showModal();
  }
  async save() {
    const f = this.d()!, lines = (s: string) => s.split('\n').map(x => x.trim()).filter(Boolean), ta = lines(this.actTa), en = lines(this.actEn);
    if (f.dates.some(x => !x.date || !x.closesAt) || ta.length !== en.length) { this.error.set(this.t('e_required')); return; }
    f.activities = ta.map((x, k) => ({ ta: x, en: en[k] }));
    if (await this.act(() => this.api.saveFestival(structuredClone(f)), this.t('saved'))) this.dlg().nativeElement.close();
  }
}
