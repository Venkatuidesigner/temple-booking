import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  linkedSignal,
  signal,
  ViewEncapsulation,
} from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import { Access } from '../core/access';
import { Auth } from '../core/auth';
import { Screen } from '../core/base';
import { PageLoading } from '../core/page-loading';
import type { Area } from '../core/models';
import type { Key } from '../core/strings';
import { Avatar } from '../shared/avatar';
import { Brand } from '../shared/brand';
import { PageSkeleton } from './page-skeleton';
import { Icon, IconName } from '../shared/icon';

interface MenuLink {
  path: string;
  label: Key;
  icon: IconName;
  area: Area;
}
interface MenuGroup {
  label?: Key;
  links: MenuLink[];
}
const SETTINGS = '/admin/settings';
const COLLAPSED = 'temple-admin-narrow';

@Component({
  selector: 'app-admin',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon, Avatar, Brand, PageSkeleton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'admin',
    '[class.narrow-side]': 'narrow()',
    '(document:keydown.escape)': 'closeAll()',
    '(document:click)': 'outside($event)',
  },
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
  // Bootstrap and the admin styles apply to every admin screen, not just this shell.
  encapsulation: ViewEncapsulation.None,
})
export class AdminShell extends Screen {
  auth = inject(Auth);
  access = inject(Access);
  page = inject(PageLoading);
  private router = inject(Router);
  private host: HTMLElement = inject(ElementRef).nativeElement;
  open = signal(false);
  narrow = signal(this.saved());
  private allGroups: MenuGroup[] = [
    { links: [{ path: '/admin', label: 'dashboard', icon: 'grid', area: 'dashboard' }] },
    {
      label: 'navFestival',
      links: [
        { path: '/admin/festivals', label: 'festivals', icon: 'festival', area: 'festivals' },
        { path: '/admin/slots', label: 'slots', icon: 'clock', area: 'slots' },
        { path: '/admin/bookings', label: 'bookings', icon: 'ticket', area: 'bookings' },
        { path: '/admin/reports', label: 'reports', icon: 'chart', area: 'reports' },
      ],
    },
    {
      label: 'navWebsite',
      links: [
        { path: '/admin/pictures', label: 'pictures', icon: 'picture', area: 'pictures' },
        { path: '/admin/services', label: 'services', icon: 'lotus', area: 'services' },
        { path: '/admin/notices', label: 'notices', icon: 'megaphone', area: 'notices' },
      ],
    },
  ];
  /** The signed-in user as saved now, so a new photo shows at once. */
  me = computed(() => this.db.users.find((u) => u.id === this.auth.user()?.id) ?? this.auth.user());
  private allSettings: MenuLink[] = [
    { path: SETTINGS, label: 'general', icon: 'list', area: 'settings' },
    { path: `${SETTINGS}/temple`, label: 'templeDetails', icon: 'temple', area: 'settings' },
    { path: `${SETTINGS}/users`, label: 'users', icon: 'users', area: 'users' },
    { path: `${SETTINGS}/roles`, label: 'roles', icon: 'check', area: 'roles' },
  ];
  /** Only what this person's role opens. */
  groups = computed(() =>
    this.allGroups
      .map((group) => ({ ...group, links: group.links.filter((l) => this.access.can(l.area)) }))
      .filter((group) => group.links.length),
  );
  settingsLinks = computed(() => this.allSettings.filter((l) => this.access.can(l.area)));
  private pages = computed(() => [
    ...this.groups().flatMap((group) => group.links),
    ...this.settingsLinks(),
  ]);
  private url = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map(() => this.router.url),
    ),
    { initialValue: this.router.url },
  );
  here = computed(() => {
    const path = this.url().split('?')[0];
    return this.pages().find((l) => l.path === path)?.label ?? 'dashboard';
  });
  inSettings = computed(() => this.url().startsWith(SETTINGS));
  /** The submenu follows the page, and can be opened or closed by hand in between. */
  settingsOpen = linkedSignal(() => this.inSettings());
  pending = computed(() =>
    this.access.can('bookings') ? this.db.bookings.filter((b) => b.status === 'pending').length : 0,
  );
  urgent = computed(() =>
    this.access.can('notices') ? this.db.announcements.filter((n) => n.active && n.urgent) : [],
  );
  count = computed(() => this.pending() + this.urgent().length);
  role() {
    const role = this.access.role();
    return role ? this.localText(role.name) : '';
  }
  closeAll() {
    this.open.set(false);
    this.host
      .querySelectorAll('details[open]')
      .forEach((d) => ((d as HTMLDetailsElement).open = false));
  }
  /** A click anywhere else closes the open menus. */
  outside(e: Event) {
    this.host.querySelectorAll<HTMLDetailsElement>('details[open]').forEach((d) => {
      if (!d.contains(e.target as Node)) d.open = false;
    });
  }
  toggleSide() {
    this.narrow.update((v) => !v);
    try {
      localStorage.setItem(COLLAPSED, this.narrow() ? '1' : '');
    } catch {
      /* optional */
    }
  }
  private saved() {
    try {
      return !!localStorage.getItem(COLLAPSED);
    } catch {
      return false;
    }
  }
  out() {
    this.auth.set(null);
    void this.router.navigate(['/login']);
  }
}
