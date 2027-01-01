import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ViewportScroller } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Access } from '../core/access';
import type { PublicPart } from '../core/api-models';
import { Screen } from '../core/base';
import type { Key } from '../core/strings';
import { Brand } from '../shared/brand';
import { Icon } from '../shared/icon';

/** What each public page reads from the server when it opens. The ticket needs the festival and slot. */
const PARTS_OF_PAGE: Record<string, readonly PublicPart[]> = {
  '': ['festivals', 'slots', 'pictures', 'announcements'],
  festivals: ['festivals', 'slots', 'pictures'],
  book: ['festivals', 'slots', 'settings'],
  'my-booking': ['festivals', 'slots', 'settings'],
  services: ['services', 'settings'],
  temple: ['temple'],
  gallery: ['pictures'],
  help: ['settings', 'temple'],
  privacy: ['settings', 'temple'],
};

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
    // Each page shows what the server has now, also when the website was left open for hours.
    inject(Router)
      .events.pipe(takeUntilDestroyed())
      .subscribe((event) => {
        // The data for the first page has only just been loaded.
        if (event instanceof NavigationEnd && event.id > 1) this.readPage(event.urlAfterRedirects);
      });
  }
  private readPage(address: string) {
    const page = address.split(/[/?#]/)[1]; // "festivals" from "/festivals/lamp?day=1"
    const parts = PARTS_OF_PAGE[page] ?? [];
    this.api.refreshPublic(parts).catch((problem) => this.toast.show(this.message(problem)));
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
