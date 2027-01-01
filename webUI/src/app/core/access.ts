import { Injectable, computed, inject } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { CanActivateFn, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { filter } from 'rxjs/operators';
import { Auth } from './auth';
import type { Area } from './models';
import { roleOf } from './rules';
import { TempleApi } from './temple-api';

/** Where each area lives. The first one a person may open is their start page. */
const PATHS: Record<Area, string> = {
  dashboard: '/admin',
  festivals: '/admin/festivals',
  pictures: '/admin/pictures',
  slots: '/admin/slots',
  bookings: '/admin/bookings',
  reports: '/admin/reports',
  services: '/admin/services',
  notices: '/admin/notices',
  settings: '/admin/settings',
  users: '/admin/settings/users',
  roles: '/admin/settings/roles',
  gate: '/gate',
};

/** What the signed-in person may open, from their role as saved now. */
@Injectable({ providedIn: 'root' })
export class Access {
  private api = inject(TempleApi);
  private auth = inject(Auth);
  private router = inject(Router);
  private loaded = toObservable(computed(() => !!this.api.db()));

  role = computed(() => {
    const db = this.api.db();
    const signedIn = this.auth.user();
    if (!db || !signedIn) return undefined;
    const user = db.users.find((user) => user.id === signedIn.id);
    return user?.active ? roleOf(db, user) : undefined;
  });
  /** The page to open after signing in. */
  home = computed(() => {
    const areas = Object.keys(PATHS) as Area[];
    const first = areas.find((area) => this.can(area));
    return first ? PATHS[first] : '/login';
  });
  /** True when the person has work outside the gate. */
  inAdmin = computed(() => this.home().startsWith('/admin'));

  can(area: Area) {
    return !!this.role()?.areas.includes(area);
  }
  /** Roles are part of the data, so a guard has to wait for it, also while someone tries again. */
  ready() {
    return firstValueFrom(this.loaded.pipe(filter(Boolean)));
  }

  async signOut() {
    this.auth.set(null);
    await this.router.navigate(['/login']);
    this.api.forgetStaff(); // only now, because the page that was open still showed the data
  }
  /** The server no longer accepts the sign-in: it is too old, or the person was switched off. */
  async sessionEnded() {
    this.auth.set(null);
    if (/^\/(admin|gate|change-password)/.test(this.router.url))
      await this.router.navigate(['/login'], { queryParams: { ended: 1 } });
    this.api.forgetStaff();
  }
}

/** For pages that anyone with a login may open. */
export const signedInGuard: CanActivateFn = async () => {
  const access = inject(Access);
  const router = inject(Router);
  await access.ready();
  return !!access.role() || router.createUrlTree(['/login']);
};

/** Lets a person in only when their role includes the area. */
export const areaGuard =
  (area: Area): CanActivateFn =>
  async () => {
    const access = inject(Access);
    const auth = inject(Auth);
    const router = inject(Router);
    await access.ready();
    if (access.can(area)) return true;
    if (!auth.user()) return router.createUrlTree(['/login']);
    // Someone without the dashboard starts on their own first page instead.
    if (area === 'dashboard' && access.inAdmin()) return router.createUrlTree([access.home()]);
    return router.createUrlTree(['/login'], { queryParams: { denied: 1 } });
  };
