import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ViewportScroller } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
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
      (f) => f.status === 'published' && f.dates.some((d) => d.date >= today),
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
