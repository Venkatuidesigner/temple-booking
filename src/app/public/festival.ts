import { ChangeDetectionStrategy, Component, computed, input, linkedSignal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Screen } from '../core/base';
import type { Key } from '../core/strings';
import { Art } from '../shared/art';
import { Icon } from '../shared/icon';
import { Reveal } from '../shared/motion';

@Component({
  selector: 'app-festival', imports: [RouterLink, Art, Icon, Reveal], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `@if (f(); as f) {
  <header class="fest-hero"><div class="in">
    <div class="words">
      <a class="crumb" routerLink="/festivals"><app-icon name="back" />{{ t('festivals') }}</a>
      <h1>{{ b(f.name) }}</h1><p class="lead">{{ b(f.desc) }}</p>
      <p class="when"><app-icon name="calendar" />{{ i.shortDate(f.dates[0].date) }}@if (f.dates.length > 1) { – {{ i.shortDate(f.dates[f.dates.length - 1].date) }} }</p>
      @if (f.needsApproval) { <p class="note"><app-icon name="alert" />{{ t('approvalNote') }}</p> }
      @if (canBook()) { <a class="btn big gold" [routerLink]="['/book', f.id]">{{ t('bookVisit') }}<app-icon name="arrow" /></a> } @else { <p class="tag pending">{{ t('noBookingYet') }}</p> }
    </div>
    <app-art [type]="f.art" />
  </div></header>
  <section class="band"><div class="in split top">
    <div>
      <h2 class="title">{{ t('timings') }}</h2>
      <div class="daytabs" role="group" [attr.aria-label]="t('chooseDate')">@for (d of f.dates; track d.date) { <button type="button" [class.on]="day() === d.date" [attr.aria-pressed]="day() === d.date" (click)="day.set(d.date)"><b>{{ i.day(d.date) }}</b>{{ i.weekday(d.date) }}</button> }</div>
      @for (date of [day()]; track date) {
        <h3>{{ i.date(date) }}</h3>
        <ul class="timeline">@for (s of slots(date); track s.id) { <li [class.off]="s.state !== 'open'">
          <span class="when"><app-icon name="clock" />{{ i.slot(s) }}</span>
          <i class="meter"><i [style.width.%]="s.pct"></i></i>
          <b>{{ s.state === 'open' ? t('left', s.left) : t($any(s.state)) }}</b>
          @if (s.state === 'open') { <a class="btn line" [routerLink]="['/book', f.id]" [queryParams]="{ date: date }" [attr.aria-label]="t('bookVisit') + ', ' + i.slot(s)"><app-icon name="arrow" /></a> } @else { <span></span> }
        </li> }</ul>
      }
    </div>
    <div class="aside">
      <div class="sheet" appReveal><h2><app-icon name="lotus" />{{ t('activities') }}</h2><ul class="plain">@for (a of f.activities; track $index) { <li>{{ b(a) }}</li> }</ul></div>
      <div class="sheet gilt" appReveal="1"><h2><app-icon name="alert" />{{ t('instructions') }}</h2><p>{{ b(f.instructions) }}</p></div>
    </div>
  </div></section> } @else { <section class="band"><div class="in empty"><app-icon name="festival" /><h1>{{ t('noData') }}</h1><a class="btn" routerLink="/festivals">{{ t('festivals') }}</a></div></section> }`,
})
export class FestivalPage extends Screen {
  id = input.required<string>();
  f = computed(() => this.db.festivals.find(f => f.id === this.id() && f.status === 'published'));
  /** The first date that has not passed, until the devotee picks another. */
  day = linkedSignal(() => { const d = this.f()?.dates ?? []; return (d.find(x => x.date >= this.api.now().slice(0, 10)) ?? d[0])?.date ?? ''; });
  slots(date: string) { return this.db.slots.filter(s => s.festivalId === this.id() && s.date === date).sort((a, b) => a.start.localeCompare(b.start)).map(s => { const left = this.R.placesLeft(this.db, s); return { ...s, state: this.R.slotState(this.db, s, this.api.now()) as Key, left, pct: 100 - left / s.capacity * 100 }; }); }
  canBook() { return this.f()!.dates.some(d => this.slots(d.date).some(s => s.state === 'open')); }
}
