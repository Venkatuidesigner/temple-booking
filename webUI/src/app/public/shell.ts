import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ViewportScroller } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Access } from '../core/access';
import { Screen } from '../core/base';
import type { Key } from '../core/strings';
import { Brand } from '../shared/brand';
import { Icon } from '../shared/icon';

@Component({
  selector: 'app-public',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon, Brand],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'public', '(window:scroll)': 'onScroll()' },
  templateUrl: './shell.html',
})
export class PublicShell extends Screen {
  access = inject(Access);
  constructor() {
    super();
    inject(ViewportScroller).setOffset([0, 72]); // anchor links stop below the sticky header
    // A page left open for hours shows new festivals and notices at the next step.
    inject(Router)
      .events.pipe(takeUntilDestroyed())
      .subscribe((event) => {
        if (event instanceof NavigationEnd)
          this.api.refresh().catch((problem) => this.toast.show(this.message(problem)));
      });
  }
  readonly year = this.api.now().slice(0, 4);
  /** Every public page, for the site map in the footer. */
  pages = computed(() => {
    const all: { path: string; label: Key }[] = [
      { path: '/', label: 'home' },
      { path: '/festivals', label: 'festivals' },
      { path: '/book', label: 'bookVisit' },
      { path: '/my-booking', label: 'myBooking' },
      { path: '/services', label: 'services' },
      { path: '/temple', label: 'templeInfo' },
      { path: '/gallery', label: 'photos' },
      { path: '/help', label: 'help' },
    ];
    return all.filter((page) => page.path !== '/services' || this.db.settings.servicesEnabled);
  });
  festivals = computed(() => {
    const today = this.api.now().slice(0, 10);
    return this.db.festivals.filter(
      (festival) =>
        festival.status === 'published' && festival.dates.some((day) => day.date >= today),
    );
  });
  /** "Login" for visitors; the way back to work for someone already signed in. */
  staffLink = computed<Key>(() => {
    if (!this.access.role()) return 'login';
    return this.access.inAdmin() ? 'crumb' : 'gate';
  });
  scrolled = signal(false);
  onScroll() {
    this.scrolled.set(window.scrollY > 24);
  }
}
