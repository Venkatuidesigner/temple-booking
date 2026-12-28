import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import type { BookingStatus } from '../core/models';
import { Icon, IconName } from '../shared/icon';
import { Count, Reveal } from '../shared/motion';
import { FILTERS, Filtered } from './filter';

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
@Component({
  selector: 'app-dashboard', imports: [FormsModule, RouterLink, Icon, Count, Reveal], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="head"><h1>{{ t('dashboard') }}</h1>
    <nav class="quick" [attr.aria-label]="t('quick')">
      <a class="btn" routerLink="/admin/festivals"><app-icon name="plus" />{{ t('addFest') }}</a>
      <a class="btn line" routerLink="/admin/slots"><app-icon name="clock" />{{ t('slots') }}</a>
      <a class="btn line" routerLink="/admin/notices"><app-icon name="megaphone" />{{ t('addNotice') }}</a>
      <a class="btn line" routerLink="/gate"><app-icon name="gate" />{{ t('gate') }}</a>
    </nav></div>
  <div class="panel">${FILTERS}</div>
  <dl class="kpis">@for (k of kpis(); track k[0]; let n = $index) { <div [appReveal]="n"><dt>{{ t($any(k[0])) }}</dt><dd [appCount]="k[1]"></dd><app-icon [name]="kpiIcon[k[0]]" /></div> }</dl>
  <section class="panel attn" [class.calm]="!pending() && !nearly().length"><h2><app-icon name="bell" />{{ t('attention') }}</h2><ul>
    @if (pending()) { <li><a routerLink="/admin/bookings" [queryParams]="{ status: 'pending' }">{{ t('pendingN', pending()) }}<app-icon name="arrow" /></a></li> }
    @for (s of nearly(); track s.id) { <li><a routerLink="/admin/slots" [queryParams]="{ festival: s.festivalId, date: s.date }">{{ t('nearlyN', festName(s.festivalId) + ', ' + i.shortDate(s.date) + ', ' + i.time(s.start), s.pct) }}<app-icon name="arrow" /></a></li> }
    @if (!pending() && !nearly().length) { <li>{{ t('nothing') }}</li> }</ul></section>
  <div class="charts">
    <section class="panel span2" appReveal><div class="head"><div><h2>{{ t('trend') }}</h2><p class="sub">{{ t('total', trendTotal()) }} · {{ t('lastDays', range()) }}</p></div></div>
      <div class="trend" role="img" [attr.aria-label]="t('trend') + ': ' + t('total', trendTotal())">
        <svg viewBox="0 0 100 40" preserveAspectRatio="none"><defs><linearGradient id="trendfill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--s2)" stop-opacity=".32"/><stop offset="1" stop-color="var(--s2)" stop-opacity="0"/></linearGradient></defs>
          <path class="area" [attr.d]="trend().area" fill="url(#trendfill)"/><path class="line" [attr.d]="trend().line" pathLength="1"/></svg>
        <p><span>{{ i.shortDate(daily()[0].date) }}</span><span>{{ i.shortDate(daily()[daily().length - 1].date) }}</span></p></div></section>
    <section class="panel span2" appReveal><div class="head"><div><h2>{{ t('c_daily') }}</h2><p class="sub">{{ t('lastDays', range()) }}</p></div>
        <div class="segment" role="group" [attr.aria-label]="t('date')">@for (r of ranges; track r[0]) { <button type="button" [class.on]="range() === r[0]" [attr.aria-pressed]="range() === r[0]" (click)="range.set(r[0])">{{ t(r[1]) }}</button> }</div></div>
      <div class="cols" [class.dense]="range() > 14">@for (d of daily(); track d.date) { <div tabindex="0" [attr.data-tip]="i.shortDate(d.date) + ': ' + d.n"><b>{{ d.n || '' }}</b><i [style.height.%]="d.h"></i><span>{{ i.day(d.date) }}</span></div> }</div></section>
    <section class="panel" appReveal><h2>{{ t('c_status') }}</h2>
      <div class="donutwrap"><div class="donut" [style.background]="statusRing()" role="img" [attr.aria-label]="t('c_status')"><b [appCount]="rows().length"></b></div>
      <ul class="keys">@for (s of byStatus(); track s.status) { <li><i [style.background]="s.color"></i><span>{{ t($any('s_' + s.status)) }}</span><b>{{ s.n }}</b></li> }</ul></div></section>
    <section class="panel" appReveal><h2>{{ t('arrivalRate') }}</h2>
      <div class="donutwrap"><div class="donut" [style.background]="'conic-gradient(var(--s2) ' + arrival() + '%, color-mix(in srgb, var(--s2) 16%, transparent) 0)'" role="img" [attr.aria-label]="t('arrivalRate') + ' ' + arrival() + '%'"><b>{{ arrival() }}%</b></div></div>
      <p class="sub center">{{ t('c_att') }}</p></section>
    <section class="panel" appReveal><h2>{{ t('c_fest') }}</h2>@for (f of byFest(); track f.id) { <div class="hbar" tabindex="0" [attr.data-tip]="f.name + ': ' + f.n"><span>{{ f.name }}</span><i><i [style.width.%]="f.w"></i></i><b>{{ f.n.toLocaleString('en-IN') }}</b></div> } @empty { <p class="sub">{{ t('noData') }}</p> }</section>
    <section class="panel" appReveal><h2>{{ t('c_slot') }}</h2>@for (s of bySlot(); track s.start) { <div class="hbar" tabindex="0" [attr.data-tip]="i.slot(s) + ': ' + s.n + ' / ' + s.cap"><span>{{ i.slot(s) }}</span><i class="track"><i [style.width.%]="s.n / s.cap * 100"></i></i><b>{{ s.n }} / {{ s.cap }}</b></div> } @empty { <p class="sub">{{ t('noData') }}</p> }</section>
    <section class="panel span2" appReveal><h2>{{ t('c_att') }}</h2><p class="legend"><span class="k1">{{ t('booked') }}</span><span class="k2">{{ t('came2') }}</span></p>
      @for (s of attend(); track s.id) { <div class="hbar pair" tabindex="0" [attr.data-tip]="i.shortDate(s.date) + ', ' + i.slot(s) + ': ' + s.n + ' / ' + s.came"><span>{{ i.shortDate(s.date) }}, {{ i.time(s.start) }}</span><i><i [style.width.%]="s.n / attMax() * 100"></i><i class="c2" [style.width.%]="s.came / attMax() * 100"></i></i><b>{{ s.n }} / {{ s.came }}</b></div> } @empty { <p class="sub">{{ t('noData') }}</p> }</section>
    <section class="panel" appReveal><div class="head"><h2>{{ t('recentBk') }}</h2><a routerLink="/admin/bookings">{{ t('viewAll') }}</a></div>
      <ul class="feed">@for (x of recent(); track x.ref) { <li><span class="avatar">{{ x.name.charAt(0) }}</span><span><b>{{ x.name }}</b><small>{{ x.ref }}, {{ i.people(x.people) }}, {{ i.dateTime(x.createdAt) }}</small></span><span class="tag {{ x.status }}">{{ t($any('s_' + x.status)) }}</span></li> } @empty { <li class="sub">{{ t('noData') }}</li> }</ul></section>
    <section class="panel" appReveal><div class="head"><h2>{{ t('recentAct') }}</h2><a routerLink="/admin/audit">{{ t('viewAll') }}</a></div>
      <ul class="timeline2">@for (a of db.audit.slice(0, 6); track $index) { <li><b>{{ a.action }}</b><small>{{ a.target }}, {{ a.who }}, {{ i.dateTime(a.at) }}</small></li> } @empty { <li class="sub">{{ t('noData') }}</li> }</ul></section>
  </div>`,
})
export class Dashboard extends Filtered {
  range = signal(14);
  readonly ranges = [[7, 'days7'], [14, 'days14'], [30, 'days30']] as const;
  readonly kpiIcon: Record<string, IconName> = { k_fest: 'festival', k_active: 'calendar', k_book: 'ticket', k_today: 'plus', k_dev: 'users', k_left: 'grid', k_canc: 'cross', k_in: 'check' };
  private readonly colors: Record<BookingStatus, string> = { pending: 'var(--s2)', confirmed: '#2f7d5c', checkedin: 'var(--s1)', cancelled: '#a4524c', rejected: '#8d8e9e' };
  trendTotal = computed(() => sum(this.daily().map(d => d.n)));
  /** Running total of bookings over the chosen days, drawn in a 100 × 40 box. */
  trend = computed(() => {
    const d = this.daily(), total = Math.max(1, this.trendTotal());
    let run = 0;
    const points = d.map((x, k) => { run += x.n; return `${(k / Math.max(1, d.length - 1) * 100).toFixed(2)} ${(38 - run / total * 34).toFixed(2)}`; });
    const line = 'M' + points.join(' L');
    return { line, area: `${line} L100 40 L0 40 Z` };
  });
  byStatus = computed(() => this.statuses.map(status => ({ status, color: this.colors[status], n: this.rows().filter(b => b.status === status).length })));
  statusRing = computed(() => {
    const total = this.rows().length;
    if (!total) return 'var(--line)';
    let at = 0;
    return `conic-gradient(${this.byStatus().map(s => { const from = at; at += s.n / total * 100; return `${s.color} ${from}% ${at}%`; }).join(', ')})`;
  });
  /** People who arrived as a share of people booked, in slots that have finished. */
  arrival = computed(() => { const booked = sum(this.attend().map(s => s.n)); return booked ? Math.round(sum(this.attend().map(s => s.came)) / booked * 100) : 0; });
  recent = computed(() => [...this.rows()].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6));
  private live = computed(() => this.rows().filter(this.R.isActive));
  private today = this.api.now().slice(0, 10);
  pending = computed(() => this.rows().filter(b => b.status === 'pending').length);
  nearly = computed(() => this.slots().filter(s => this.R.slotState(this.db, s, this.api.now()) === 'open').map(s => ({ ...s, pct: Math.floor(100 - this.R.placesLeft(this.db, s) / s.capacity * 100) })).filter(s => s.pct >= 85));
  kpis = computed((): [string, number][] => {
    const fests = this.db.festivals.filter(f => !this.fFest() || f.id === this.fFest());
    return [['k_fest', fests.length], ['k_active', fests.filter(f => f.status === 'published' && f.dates.some(d => d.date >= this.today)).length],
      ['k_book', this.live().length], ['k_today', this.rows().filter(b => b.createdAt.startsWith(this.today)).length], ['k_dev', new Set(this.live().map(b => b.mobile)).size],
      ['k_left', sum(this.slots().filter(s => this.R.slotState(this.db, s, this.api.now()) === 'open').map(s => this.R.placesLeft(this.db, s)))],
      ['k_canc', this.rows().filter(b => b.status === 'cancelled').length], ['k_in', sum(this.live().map(b => b.actual ?? 0))]];
  });
  daily = computed(() => {
    const t0 = Date.parse(this.today + 'T00:00Z'), a = Array.from({ length: this.range() }, (_, k) => { const date = new Date(t0 - (this.range() - 1 - k) * 864e5).toISOString().slice(0, 10); return { date, n: this.rows().filter(b => b.createdAt.startsWith(date)).length }; });
    const m = Math.max(1, ...a.map(x => x.n)); return a.map(x => ({ ...x, h: x.n / m * 100 }));
  });
  byFest = computed(() => {
    const a = this.db.festivals.map(f => ({ id: f.id, name: this.b(f.name), n: sum(this.live().filter(b => b.festivalId === f.id).map(b => b.people)) })).filter(x => x.n).sort((x, y) => y.n - x.n);
    return a.map(x => ({ ...x, w: x.n / a[0].n * 100 }));
  });
  bySlot = computed(() => this.times().filter(h => !this.fSlot() || h === this.fSlot()).map(start => {
    const s = this.slots().filter(x => x.start === start), ids = new Set(s.map(x => x.id));
    return { start, end: s[0]?.end ?? start, cap: sum(s.map(x => x.capacity)), n: sum(this.live().filter(b => ids.has(b.slotId)).map(b => b.people)) };
  }).filter(x => x.cap));
  attend = computed(() => this.slots().filter(s => this.R.slotEnd(s) <= this.api.now()).map(s => { const r = this.live().filter(b => b.slotId === s.id); return { ...s, n: sum(r.map(b => b.people)), came: sum(r.map(b => b.actual ?? 0)) }; }).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)));
  attMax = computed(() => Math.max(1, ...this.attend().map(s => s.n)));
}
