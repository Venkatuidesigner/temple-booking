import { Injectable, inject, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import type { Role, User } from './models';

/** Demo sign-in: choosing a user is enough. The API replaces this with a password check and a JWT. */
@Injectable({ providedIn: 'root' })
export class Auth {
  readonly user = signal<User | null>(this.read());
  private read(): User | null { try { return JSON.parse(sessionStorage.getItem('temple-user') ?? 'null'); } catch { return null; } }
  set(user: User | null) {
    this.user.set(user);
    try { if (user) sessionStorage.setItem('temple-user', JSON.stringify(user)); else sessionStorage.removeItem('temple-user'); } catch { /* lasts until reload */ }
  }
  is(...roles: Role[]) { const u = this.user(); return !!u && roles.includes(u.role); }
}
export const roleGuard = (...roles: Role[]): CanActivateFn => () => {
  const auth = inject(Auth), router = inject(Router);
  return auth.is(...roles) || router.createUrlTree(['/login'], auth.user() ? { queryParams: { denied: 1 } } : {});
};
