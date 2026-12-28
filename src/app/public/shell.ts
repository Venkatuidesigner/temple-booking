import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ViewportScroller } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Screen } from '../core/base';
import { Brand } from '../shared/brand';
import { Icon } from '../shared/icon';

@Component({
  selector: 'app-public', imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon, Brand], changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'public', '(window:scroll)': 'onScroll()' },
  template: `
  <a class="skip" href="#main" (click)="$event.preventDefault(); main.focus()">{{ t('skip') }}</a>
  <header class="masthead noprint" [class.scrolled]="scrolled()">
    <a class="brand" routerLink="/"><app-brand /><span>{{ b(db.temple.name) }}<small>{{ b(db.temple.place) }}</small></span></a>
    <nav class="topnav">
      <a routerLink="/festivals" routerLinkActive="on">{{ t('festivals') }}</a>
      <a routerLink="/my-booking" routerLinkActive="on">{{ t('myBooking') }}</a>
      @if (db.settings.servicesEnabled) { <a routerLink="/services" routerLinkActive="on">{{ t('services') }}</a> }
      <a routerLink="/temple" routerLinkActive="on">{{ t('templeInfo') }}</a>
    </nav>
    <button class="lang" type="button" (click)="i.toggle()" [attr.lang]="i.lang() === 'ta' ? 'en' : 'ta'"><app-icon name="globe" />{{ i.lang() === 'ta' ? 'English' : 'தமிழ்' }}</button>
    <a class="btn gold cta" routerLink="/book">{{ t('bookVisit') }}</a>
  </header>
  <main #main id="main" tabindex="-1"><router-outlet /></main>
  <footer class="foot noprint"><div class="in">
    <div class="id"><app-brand /><p><strong>{{ b(db.temple.name) }}</strong>{{ b(db.temple.place) }}</p></div>
    <p><app-icon name="pin" /> {{ b(db.temple.address) }}<br><app-icon name="phone" /> {{ db.temple.phone }}</p>
    <p><a routerLink="/temple">{{ t('templeInfo') }}</a><br><a routerLink="/login">{{ t('staffIn') }}</a></p>
  </div><p class="legal">{{ t('sample', i.dateTime(api.now())) }} <a routerLink="/temple" fragment="credits">{{ t('credits') }}</a></p></footer>
  <nav class="tabbar noprint" [attr.aria-label]="t('menu')">
    <a routerLink="/festivals" routerLinkActive="on"><app-icon name="festival" /><span>{{ t('festivals') }}</span></a>
    <a class="main" routerLink="/book" routerLinkActive="on"><i><app-icon name="calendar" /></i><span>{{ t('bookVisit') }}</span></a>
    <a routerLink="/my-booking" routerLinkActive="on"><app-icon name="ticket" /><span>{{ t('myBooking') }}</span></a>
    @if (db.settings.servicesEnabled) { <a routerLink="/services" routerLinkActive="on"><app-icon name="lotus" /><span>{{ t('services') }}</span></a> }
    <a routerLink="/temple" routerLinkActive="on"><app-icon name="temple" /><span>{{ t('templeInfo') }}</span></a>
  </nav>`,
})
export class PublicShell extends Screen {
  constructor() {
    super();
    inject(ViewportScroller).setOffset([0, 72]); // anchor links stop below the sticky header
  }
  scrolled = signal(false);
  onScroll() { this.scrolled.set(window.scrollY > 24); }
}
