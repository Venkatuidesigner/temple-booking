import { ChangeDetectionStrategy, Component, ElementRef, OnDestroy, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import jsQR from 'jsqr';
import { Auth } from '../core/auth';
import { Screen } from '../core/base';
import type { Booking } from '../core/models';
import { Icon } from '../shared/icon';
import { Count } from '../shared/motion';
import { Qty } from '../shared/qty';

@Component({
  selector: 'app-gate', imports: [FormsModule, RouterLink, Qty, Icon, Count], changeDetection: ChangeDetectionStrategy.OnPush, host: { class: 'gate' },
  template: `<header><span class="badge"><app-icon name="gate" /></span><div class="ttl"><h1>{{ t('gate') }}</h1><span>{{ i.date(today) }}</span></div><button type="button" (click)="i.toggle()">{{ i.lang() === 'ta' ? 'English' : 'தமிழ்' }}</button>@if (auth.is('super', 'admin')) { <a routerLink="/admin" [attr.aria-label]="t('dashboard')" [title]="t('dashboard')"><app-icon name="grid" /></a> }<button type="button" (click)="out()" [attr.aria-label]="t('signOut')" [title]="t('signOut')"><app-icon name="logout" /></button></header>
  <main>
  @if (slot(); as s) {
    <div class="tabs" role="radiogroup" [attr.aria-label]="t('slotNow')">@for (x of slots(); track x.id) { <label><input type="radio" name="slot" [value]="x.id" [ngModel]="s.id" (ngModelChange)="slotId.set($event)"><span>{{ i.slot(x) }}<small>{{ t('seats', R.bookedCount(db, x.id), x.capacity) }}</small></span></label> }</div>
    <div class="nums"><section class="arrive"><div class="ring" [style.--p]="booked() ? came() / booked() * 100 : 0"><b [appCount]="came()"></b></div><div><h2>{{ t('arrived') }}</h2><p>{{ t('expected', booked()) }}</p></div></section>
      <section><h2>{{ t('walkins') }}</h2><p><b [appCount]="s.walkIns"></b> {{ t('ofQuota', s.walkInQuota) }}</p><i class="meter"><i [style.width.%]="s.walkInQuota ? s.walkIns / s.walkInQuota * 100 : 0"></i></i><div class="row"><button type="button" class="pm" [disabled]="busy() || !s.walkIns" (click)="walk(-1)" [attr.aria-label]="t('less')">−1</button><button type="button" class="pm" [disabled]="busy()" (click)="walk(1)">+1</button><button type="button" class="pm" [disabled]="busy()" (click)="walk(5)">+5</button></div></section></div>
    @if (werr()) { <p class="err" role="alert">{{ werr() }}</p> }
  } @else { <p class="empty"><app-icon name="clock" />{{ t('noSlots') }}</p> }

  @if (!cur()) {
    <form class="find" novalidate (ngSubmit)="look(q())"><label for="q">{{ t('enterRef') }}</label><input id="q" name="q" autocomplete="off" autocapitalize="characters" placeholder="OAT-" [(ngModel)]="q"><button class="go"><app-icon name="search" />{{ t('check') }}</button><button class="alt" type="button" (click)="cam() ? stop() : scan()"><app-icon [name]="cam() ? 'cross' : 'qr'" />{{ t(cam() ? 'stopScan' : 'scan') }}</button></form>
    <div class="scanner" [class.on]="cam()"><video #v playsinline muted></video><i aria-hidden="true"></i><span aria-hidden="true"></span></div>
    @if (hits().length) { <h2>{{ t('pick') }}</h2><ul class="hits">@for (h of hits(); track h.ref) { <li><button type="button" (click)="pick(h)"><b>{{ h.name }}</b><span>{{ i.shortDate(h.date) }}, {{ i.time(slotOf(h).start) }}, {{ i.people(h.people) }}, {{ t($any('s_' + h.status)) }}</span></button></li> }</ul> }
    @if (error()) { <p class="big bad" role="alert"><app-icon name="alert" />{{ error() }}</p> } @else if (!hits().length) { <p class="sub">{{ t('tryIt', 'OAT-GATE2', '9000000002') }}</p> }
  }
  @if (cur(); as x) {
    <section class="card {{ verdict().kind }}" role="status"><span class="mark" aria-hidden="true"><app-icon [name]="verdict().kind === 'yes' ? 'check' : verdict().kind === 'warn' ? 'alert' : 'cross'" /></span><h2>{{ verdict().text }}</h2>
      <p class="nm">{{ x.name }}</p><p>{{ x.ref }}, {{ mask(x.mobile) }}</p><p>{{ i.shortDate(x.date) }}, {{ i.slot(slotOf(x)) }}, {{ i.people(x.people) }}</p>@if (x.assist) { <p class="help">{{ t('needsHelp') }}</p> }
      @if (verdict().kind === 'yes' || verdict().kind === 'warn') { <div class="cnt"><span>{{ t('came') }}</span><app-qty [(value)]="actual" [max]="x.people" [less]="t('less')" [more]="t('moreP')" /></div>@if (error()) { <p class="err" role="alert">{{ error() }}</p> }<button class="go" type="button" [disabled]="busy()" (click)="enter(x)"><app-icon name="check" />{{ t('checkinBtn', actual()) }}</button> }
      <button class="alt" type="button" (click)="next()">{{ t('nextDev') }}<app-icon name="arrow" /></button></section>
  }
  <section class="log"><h2><app-icon name="history" />{{ t('todayIn') }}</h2>
    <ul>@for (b of arrivals(); track b.ref) { <li><span class="avatar">{{ b.name.charAt(0) }}</span><span><b>{{ b.name }}</b><small>{{ b.ref }}, {{ i.time(b.checkedInAt!.slice(11, 16)) }}</small></span><strong>{{ i.people(b.actual ?? 0) }}</strong></li> } @empty { <li class="sub">{{ t('noneIn') }}</li> }</ul></section>
  <p class="sampleline">{{ t('sample', i.dateTime(api.now())) }}</p></main>`,
})
export class Gate extends Screen implements OnDestroy {
  auth = inject(Auth); private router = inject(Router); private v = viewChild<ElementRef<HTMLVideoElement>>('v');
  today = this.api.now().slice(0, 10);
  slotId = signal(''); q = signal(''); hits = signal<Booking[]>([]); ref = signal(''); actual = signal(1); cam = signal(false); werr = signal(''); private stream?: MediaStream;
  slots = computed(() => this.db.slots.filter(s => s.date === this.today && this.db.festivals.some(f => f.id === s.festivalId && f.status === 'published')).sort((a, b) => a.start.localeCompare(b.start)));
  slot = computed(() => this.slots().find(s => s.id === this.slotId()) ?? this.slots().find(s => this.R.slotEnd(s) > this.api.now()) ?? this.slots()[0]);
  private inSlot = computed(() => this.db.bookings.filter(b => b.slotId === this.slot()?.id && this.R.isActive(b)));
  booked = computed(() => this.inSlot().reduce((n, b) => n + b.people, 0));
  came = computed(() => this.inSlot().reduce((n, b) => n + (b.actual ?? 0), 0));
  /** The latest check-ins for today's slots, newest first. */
  arrivals = computed(() => this.db.bookings.filter(b => b.status === 'checkedin' && b.date === this.today && !!b.checkedInAt).sort((a, b) => b.checkedInAt!.localeCompare(a.checkedInAt!)).slice(0, 8));
  cur = computed(() => this.db.bookings.find(b => b.ref === this.ref()));
  verdict = computed<{ kind: 'yes' | 'warn' | 'no'; text: string }>(() => {
    const b = this.cur()!;
    if (b.status === 'checkedin') return { kind: 'no', text: this.t('e_already_in', this.i.dateTime(b.checkedInAt!)) };
    if (b.status === 'pending') return { kind: 'no', text: this.t('e_not_approved') };
    if (b.status !== 'confirmed') return { kind: 'no', text: this.t('e_not_active') };
    if (b.date !== this.today) return { kind: 'no', text: this.t('otherDay', this.i.date(b.date)) };
    return b.slotId === this.slot()?.id ? { kind: 'yes', text: this.t('okEnter') } : { kind: 'warn', text: this.t('otherSlot', this.i.slot(this.slotOf(b))) };
  });
  slotOf(b: Booking) { return this.db.slots.find(s => s.id === b.slotId)!; }
  mask(m: string) { return '••••••' + m.slice(-4); }
  pick(b: Booking) { this.stop(); this.error.set(''); this.hits.set([]); this.actual.set(b.people); this.ref.set(b.ref); setTimeout(() => document.querySelector('.gate .card')?.scrollIntoView({ block: 'start', behavior: 'smooth' })); }
  look(text: string) {
    const q = text.trim().toUpperCase(); this.error.set(''); this.hits.set([]);
    const found = /^\d{10}$/.test(q) ? this.db.bookings.filter(b => b.mobile === q).sort((a, b) => Number(b.date === this.today) - Number(a.date === this.today)) : this.db.bookings.filter(b => b.ref === (q.startsWith('OAT-') ? q : 'OAT-' + q));
    if (found.length === 1) this.pick(found[0]); else if (found.length) this.hits.set(found); else this.error.set(this.t('e_not_found'));
  }
  async enter(b: Booking) { if (await this.act(() => this.api.checkIn(b.ref, this.actual()), this.t('inDone', b.name))) this.next(); }
  next() { this.ref.set(''); this.q.set(''); this.error.set(''); setTimeout(() => document.getElementById('q')?.focus()); }
  async walk(n: number) { this.werr.set(''); const keep = this.error(); if (!(await this.act(() => this.api.walkIns(this.slot()!.id, n)))) this.werr.set(this.error()); this.error.set(keep); }
  out() { this.auth.set(null); void this.router.navigate(['/login']); }

  async scan() {
    this.error.set('');
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      const v = this.v()!.nativeElement; v.srcObject = this.stream; await v.play(); this.cam.set(true);
      const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true })!;
      const tick = () => {
        if (!this.cam()) return;
        if (v.videoWidth) {
          const k = Math.min(1, 640 / v.videoWidth); c.width = v.videoWidth * k; c.height = v.videoHeight * k; g.drawImage(v, 0, 0, c.width, c.height);
          const hit = jsQR(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
          if (hit?.data) { this.stop(); this.q.set(hit.data); this.look(hit.data); return; }
        }
        setTimeout(tick, 120);
      };
      tick();
    } catch { this.stop(); this.error.set(this.t('noCam')); }
  }
  stop() { this.cam.set(false); this.stream?.getTracks().forEach(t => t.stop()); this.stream = undefined; }
  ngOnDestroy() { this.stop(); }
}
