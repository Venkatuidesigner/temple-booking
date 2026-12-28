import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Screen } from '../core/base';
import { Calendar } from '../shared/calendar';
import { Icon } from '../shared/icon';
import { Qty } from '../shared/qty';
import { Ticket } from '../shared/ticket';

@Component({
  selector: 'app-book', imports: [FormsModule, RouterLink, Qty, Ticket, Icon, Calendar], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
<section class="band booking"><div class="in" [class.narrow]="step() !== 1">
@if (step() < 4) {
  <ol class="stepper" [attr.aria-label]="t('step', step())">
    @for (label of stepNames; track label; let k = $index) {
      <li [class.done]="step() > k + 1" [class.now]="step() === k + 1" [attr.aria-current]="step() === k + 1 ? 'step' : null"><i>@if (step() > k + 1) { <app-icon name="check" /> } @else { {{ k + 1 }} }</i><span>{{ t(label) }}</span></li>
    }
  </ol>
}
@switch (step()) {
@case (1) {
  <div class="pane">
  <h1 tabindex="-1">{{ t('bookVisit') }}</h1>
  @if (error()) { <p class="err" role="alert">{{ error() }}</p> }
  <div class="bookgrid">
  <div class="choices">
    <section class="sheet"><h2><app-icon name="festival" />{{ t('chooseFest') }}</h2>
      <div class="choice fests" role="radiogroup" [attr.aria-label]="t('chooseFest')">@for (f of fests(); track f.id) { <label><input type="radio" name="f" [value]="f.id" [ngModel]="festId()" (ngModelChange)="setFest($event)"><span>{{ b(f.name) }}</span></label> } @empty { <p class="empty">{{ t('noBookingYet') }}</p> }</div>
      @if (fest(); as f) { <p class="sub about">{{ b(f.desc) }}</p> @if (f.needsApproval) { <p class="note"><app-icon name="alert" />{{ t('approvalNote') }}</p> } }
    </section>
    @if (fest()) {
      <section class="sheet enter"><h2><app-icon name="calendar" />{{ t('chooseDate') }}</h2>
        <app-calendar [days]="calendarDays()" [value]="date()" (valueChange)="date.set($event); slotId.set('')" [label]="t('chooseDate')" />
      </section>
      @if (date()) {
        @for (d of [date()]; track d) {
        <section class="sheet enter"><h2><app-icon name="clock" />{{ t('chooseTime') }}</h2><p class="sub">{{ i.date(d) }}</p>
          <div class="choice slots" role="radiogroup" [attr.aria-label]="t('chooseTime')">@for (s of slots(); track s.id; let k = $index) {
            <label [class.off]="s.state !== 'open'" [class.hot]="s.state === 'open' && s.pct >= 75" [style.--k]="k"><input type="radio" name="s" [value]="s.id" [disabled]="s.state !== 'open'" [ngModel]="slotId()" (ngModelChange)="slotId.set($event)">
              <span><app-icon class="when" [name]="s.start < '09:00' ? 'sunrise' : s.start < '17:00' ? 'sun' : 'moon'" /><b>{{ i.slot(s) }}</b><em>{{ s.state === 'open' ? t('left', s.left) : t(s.state) }}</em><i class="meter"><i [style.width.%]="s.pct"></i></i>
                @if (s.state === 'open' && s.pct >= 75) { <small>{{ t('filling') }}</small> }<app-icon class="mark" name="check" /></span></label> }</div>
        </section>
        }
      }
    }
  </div>
  <aside class="summary" [class.ready]="slot()">
    <h2>{{ t('chosen') }}</h2>
    <dl>
      <div><dt>{{ t('festival') }}</dt><dd>{{ fest() ? b(fest()!.name) : '—' }}</dd></div>
      <div><dt>{{ t('date') }}</dt><dd>{{ date() ? i.date(date()) : '—' }}</dd></div>
      <div><dt>{{ t('time') }}</dt><dd>{{ slot() ? i.slot(slot()!) : '—' }}</dd></div>
    </dl>
    <button class="btn big" type="button" [disabled]="!slot()" (click)="go(2)">{{ t('next') }}<app-icon name="arrow" /></button>
  </aside>
  </div></div>
}
@case (2) {
  <div class="pane">
  <h1 tabindex="-1">{{ t('yourDetails') }}</h1><p class="chip"><app-icon name="calendar" />{{ b(fest()!.name) }}, {{ i.date(date()) }}, {{ i.slot(slot()!) }}</p>
  <form class="sheet" novalidate (ngSubmit)="toReview()">
    <label class="field" for="name">{{ t('name') }}<input id="name" name="name" autocomplete="name" maxlength="80" [(ngModel)]="name" [attr.aria-invalid]="bad() === 'name'"></label>
    <label class="field" for="mobile">{{ t('mobile') }} <small>{{ t('mobileHint') }}</small><input id="mobile" name="mobile" type="tel" inputmode="numeric" autocomplete="tel-national" maxlength="15" [(ngModel)]="mobile" [attr.aria-invalid]="bad() === 'mobile'"></label>
    <div class="field count"><span>{{ t('howMany') }} <small>{{ t('howManyHint', most()) }}</small></span><app-qty [(value)]="people" [max]="most()" [less]="t('less')" [more]="t('moreP')" /></div>
    <label class="tick"><input type="checkbox" name="assist" [(ngModel)]="assist"><span>{{ t('assist') }}</span></label>
    <details><summary>{{ t('more') }}</summary><label class="field" for="email">{{ t('email') }} <small>{{ t('optional') }}</small><input id="email" name="email" type="email" autocomplete="email" maxlength="120" [(ngModel)]="email"></label><label class="field" for="note">{{ t('note') }} <small>{{ t('optional') }}</small><textarea id="note" name="note" rows="2" maxlength="200" [(ngModel)]="note"></textarea></label></details>
    @if (error()) { <p class="err" role="alert">{{ error() }}</p> }
    <div class="next"><button class="btn big" type="submit">{{ t('next') }}<app-icon name="arrow" /></button><button class="btn big line" type="button" (click)="go(1)">{{ t('back') }}</button></div>
  </form>
  </div>
}
@case (3) {
  <div class="pane">
  <h1 tabindex="-1">{{ t('review') }}</h1>
  <div class="sheet review">
  <dl class="facts sum">
    <div><dt>{{ t('festival') }}</dt><dd>{{ b(fest()!.name) }}</dd></div><div><dt>{{ t('date') }}</dt><dd>{{ i.date(date()) }}</dd></div><div><dt>{{ t('time') }}</dt><dd>{{ i.slot(slot()!) }} <button class="link" type="button" (click)="go(1)">{{ t('change') }}</button></dd></div>
    <div><dt>{{ t('name') }}</dt><dd>{{ name() }}</dd></div><div><dt>{{ t('mobile') }}</dt><dd>{{ cleanMobile() }}</dd></div><div><dt>{{ t('count') }}</dt><dd>{{ i.people(people()) }} <button class="link" type="button" (click)="go(2)">{{ t('change') }}</button></dd></div>
    @if (assist()) { <div><dt>{{ t('note') }}</dt><dd>{{ t('assist') }}</dd></div> }
  </dl>
  </div>
  <p class="sub">{{ t('consent', db.settings.retentionDays) }}</p>
  @if (error()) { <p class="err" role="alert">{{ error() }}</p> }
  <div class="next"><button class="btn big" type="button" [class.loading]="busy()" [disabled]="busy()" (click)="confirm()">{{ busy() ? t('saving') : t('confirm') }}</button><button class="btn big line" type="button" [disabled]="busy()" (click)="go(2)">{{ t('back') }}</button></div>
  </div>
}
@case (4) {
  <div class="success">
    <div class="petals noprint" aria-hidden="true">@for (p of petals; track p) { <i [style.left.%]="(p * 37) % 100" [style.--x.px]="((p * 53) % 90) - 45" [style.animationDelay.ms]="(p * 97) % 900"></i> }</div>
    <div class="seal noprint" [class.wait]="wait()" aria-hidden="true"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path [attr.d]="wait() ? 'M26 13v14l9 6' : 'M14 27l8 8 16-17'"/></svg></div>
    <h1 tabindex="-1">{{ t(wait() ? 'doneWait' : 'done') }}</h1>@if (wait()) { <p class="lead">{{ t('doneWaitD') }}</p> }
  </div>
  <app-ticket [ref]="ref()" /><p class="noprint home"><a class="btn line" routerLink="/"><app-icon name="home" />{{ t('home') }}</a></p>
}}
</div></section>`,
})
export class Book extends Screen {
  id = input<string>(); dateParam = input<string>(undefined, { alias: 'date' });
  private el = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly stepNames = ['stChoose', 'stDetails', 'stConfirm'] as const;
  readonly petals = Array.from({ length: 18 }, (_, k) => k + 1);
  step = signal(1); festId = signal(''); date = signal(''); slotId = signal('');
  name = signal(''); mobile = signal(''); people = signal(2); assist = signal(false); email = signal(''); note = signal('');
  bad = signal(''); ref = signal(''); wait = signal(false);
  /** One key per attempt: a double tap or a retry can only ever make one booking. */
  private key = crypto.randomUUID();

  fests = computed(() => this.db.festivals.filter(f => f.status === 'published' && this.openDates(f.id).length));
  fest = computed(() => this.fests().find(f => f.id === this.festId()));
  dates = computed(() => this.openDates(this.festId()));
  slots = computed(() => this.db.slots.filter(s => s.festivalId === this.festId() && s.date === this.date()).sort((a, b) => a.start.localeCompare(b.start)).map(s => {
    const left = this.R.placesLeft(this.db, s); return { ...s, left, state: this.R.slotState(this.db, s, this.api.now()), pct: 100 - left / s.capacity * 100 };
  }));
  calendarDays = computed(() => this.dates().map(date => {
    const s = this.db.slots.filter(x => x.festivalId === this.festId() && x.date === date);
    const open = s.filter(x => this.R.slotState(this.db, x, this.api.now()) === 'open'), left = open.reduce((n, x) => n + this.R.placesLeft(this.db, x), 0);
    const full = s.some(x => this.R.slotState(this.db, x, this.api.now()) === 'full');
    return { date, off: left <= 0, note: left > 0 ? this.t('left', left) : this.t(full ? 'full' : 'closed') };
  }));
  slot = computed(() => this.slots().find(s => s.id === this.slotId()));
  most = computed(() => Math.min(this.db.settings.maxPeople, Math.max(this.slot()?.left ?? 1, 1)));
  cleanMobile = computed(() => this.mobile().replace(/[\s-]/g, '').replace(/^(\+91|0)(?=\d{10}$)/, ''));

  constructor() {
    super();
    effect(() => { const id = this.id(), d = this.dateParam(); untracked(() => { this.setFest(id && this.fests().some(f => f.id === id) ? id : this.fests().length === 1 ? this.fests()[0].id : ''); if (d && this.dates().includes(d)) this.date.set(d); }); });
  }
  private openDates(id: string) { return [...new Set(this.db.slots.filter(s => s.festivalId === id && ['open', 'full', 'closed'].includes(this.R.slotState(this.db, s, this.api.now()))).map(s => s.date))].sort(); }
  setFest(id: string) { this.festId.set(id); this.slotId.set(''); this.date.set(this.openDates(id).length === 1 ? this.openDates(id)[0] : ''); }
  go(n: number, keepError = false) {
    if (!keepError) this.error.set('');
    if (n > 1) this.people.update(p => Math.min(p, this.most()));
    this.step.set(n); window.scrollTo(0, 0);
    setTimeout(() => this.el.nativeElement.querySelector('h1')?.focus());
  }
  toReview() {
    this.bad.set('');
    try { this.R.checkPerson(this.name(), this.cleanMobile(), this.email().trim()); this.go(3); }
    catch (e) { this.error.set(this.message(e)); const c = (e as { code: string }).code; this.bad.set(c === 'bad_name' ? 'name' : c === 'bad_mobile' ? 'mobile' : 'email'); if (this.bad() !== 'email') document.getElementById(this.bad())?.focus(); }
  }
  async confirm() {
    const r = await this.act(() => this.api.book({ key: this.key, slotId: this.slotId(), name: this.name(), mobile: this.cleanMobile(), people: this.people(), assist: this.assist(), email: this.email().trim() || undefined, note: this.note().trim() || undefined }));
    if (r) { this.ref.set(r.value.ref); this.wait.set(r.value.status === 'pending'); this.go(4); return; }
    if (this.error() === this.t('e_slot_full') || this.error() === this.t('e_slot_closed')) { this.slotId.set(''); this.go(1, true); }
  }
}
