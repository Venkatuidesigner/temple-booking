import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  linkedSignal,
  signal,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import { Access } from '../core/access';
import { Auth } from '../core/auth';
import { Screen } from '../core/base';
import { PageLoading } from '../core/page-loading';
import type { Area } from '../core/models';
import type { Key } from '../core/strings';
import { TextField } from '../shared/forms';
import { Avatar } from '../shared/avatar';
import { Brand } from '../shared/brand';
import { PageSkeleton } from './page-skeleton';
import { Icon, IconName } from '../shared/icon';

interface Hit {
  icon: IconName;
  title: string;
  note: string;
  path: string;
  query?: Record<string, string>;
}
interface MenuLink {
  path: string;
  label: Key;
  icon: IconName;
  area: Area;
}
const SETTINGS = '/admin/settings';
const COLLAPSED = 'temple-admin-narrow';

@Component({
  selector: 'app-admin',
  imports: [
    FormsModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    Icon,
    Avatar,
    Brand,
    PageSkeleton,
    TextField,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'admin',
    '[class.narrow-side]': 'narrow()',
    '(document:keydown.escape)': 'closeAll()',
    '(document:click)': 'outside($event)',
    '(document:keydown.meta.k)': 'focusSearch($event)',
    '(document:keydown.control.k)': 'focusSearch($event)',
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
  private box = viewChild<TextField>('search');
  open = signal(false);
  query = signal('');
  narrow = signal(this.saved());
  private allLinks: MenuLink[] = [
    { path: '/admin', label: 'dashboard', icon: 'grid', area: 'dashboard' },
    { path: '/admin/festivals', label: 'festivals', icon: 'festival', area: 'festivals' },
    { path: '/admin/pictures', label: 'pictures', icon: 'picture', area: 'pictures' },
    { path: '/admin/slots', label: 'slots', icon: 'clock', area: 'slots' },
    { path: '/admin/bookings', label: 'bookings', icon: 'ticket', area: 'bookings' },
    { path: '/admin/services', label: 'services', icon: 'lotus', area: 'services' },
    { path: '/admin/notices', label: 'notices', icon: 'megaphone', area: 'notices' },
  ];
  /** The signed-in user as saved now, so a new photo shows at once. */
  me = computed(() => this.db.users.find((u) => u.id === this.auth.user()?.id) ?? this.auth.user());
  private allSettings: MenuLink[] = [
    { path: SETTINGS, label: 'general', icon: 'list', area: 'settings' },
    { path: `${SETTINGS}/users`, label: 'users', icon: 'users', area: 'users' },
    { path: `${SETTINGS}/roles`, label: 'roles', icon: 'check', area: 'roles' },
  ];
  /** Only what this person's role opens. */
  links = computed(() => this.allLinks.filter((l) => this.access.can(l.area)));
  settingsLinks = computed(() => this.allSettings.filter((l) => this.access.can(l.area)));
  private pages = computed(() => [...this.links(), ...this.settingsLinks()]);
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
  /** Pages, festivals and bookings that match what is typed. */
  hits = computed<Hit[]>(() => {
    const q = this.query().trim().toLowerCase();
    if (!q) return [];
    const pages: Hit[] = this.pages()
      .filter((l) => this.t(l.label).toLowerCase().includes(q))
      .map((l) => ({
        icon: l.icon,
        title: this.t(l.label),
        note: this.t('pagesH'),
        path: l.path,
      }));
    const festivals: Hit[] = (this.access.can('slots') ? this.db.festivals : [])
      .filter((f) => f.name.en.toLowerCase().includes(q) || f.name.ta.includes(q))
      .map((f) => ({
        icon: 'festival',
        title: this.b(f.name),
        note: this.t('festivals'),
        path: '/admin/slots',
        query: { festival: f.id },
      }));
    const bookings: Hit[] =
      q.length < 2 || !this.access.can('bookings')
        ? []
        : this.db.bookings
            .filter(
              (b) =>
                b.ref.toLowerCase().includes(q) ||
                b.name.toLowerCase().includes(q) ||
                b.mobile.includes(q),
            )
            .slice(0, 5)
            .map((b) => ({
              icon: 'ticket',
              title: b.name,
              note: `${b.ref} · ${this.i.shortDate(b.date)} · ${this.t(('s_' + b.status) as Key)}`,
              path: '/admin/bookings',
              query: { q: b.ref },
            }));
    return [...pages, ...festivals, ...bookings].slice(0, 9);
  });
  role() {
    const role = this.access.role();
    return role ? this.b(role.name) : '';
  }
  first() {
    const h = this.hits()[0];
    if (h) {
      this.query.set('');
      void this.router.navigate([h.path], { queryParams: h.query });
    }
  }
  focusSearch(e: Event) {
    e.preventDefault();
    this.box()?.focus();
  }
  closeAll() {
    this.open.set(false);
    this.query.set('');
    this.host
      .querySelectorAll('details[open]')
      .forEach((d) => ((d as HTMLDetailsElement).open = false));
  }
  /** A click anywhere else closes the open menus. */
  outside(e: Event) {
    this.host.querySelectorAll<HTMLDetailsElement>('details[open]').forEach((d) => {
      if (!d.contains(e.target as Node)) d.open = false;
    });
    if (!(e.target as HTMLElement).closest?.('.finder')) this.query.set('');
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
