import { Injectable, signal } from '@angular/core';
import type { User } from './models';

/** Who is signed in. TempleApi.signIn checks the password; a real API would also give a token. */
@Injectable({ providedIn: 'root' })
export class Auth {
  readonly user = signal<User | null>(this.read());
  private read(): User | null {
    try {
      return JSON.parse(sessionStorage.getItem('temple-user') ?? 'null');
    } catch {
      return null;
    }
  }
  set(user: User | null) {
    this.user.set(user);
    try {
      if (user) sessionStorage.setItem('temple-user', JSON.stringify(user));
      else sessionStorage.removeItem('temple-user');
    } catch {
      /* lasts until reload */
    }
  }
}
