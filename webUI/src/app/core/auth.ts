import { Injectable, signal } from '@angular/core';
import type { User } from './models';

/** Who is signed in, and the token the server gave them. Both end when the tab is closed. */
@Injectable({ providedIn: 'root' })
export class Auth {
  readonly user = signal<User | null>(this.read());
  readonly token = signal(this.readToken());
  private read(): User | null {
    try {
      return JSON.parse(sessionStorage.getItem('temple-user') ?? 'null');
    } catch {
      return null;
    }
  }
  private readToken(): string {
    try {
      return sessionStorage.getItem('temple-token') ?? '';
    } catch {
      return '';
    }
  }
  keepToken(token: string) {
    this.token.set(token);
    try {
      if (token) sessionStorage.setItem('temple-token', token);
      else sessionStorage.removeItem('temple-token');
    } catch {
      /* lasts until reload */
    }
  }
  /** Without a user, the token goes too. */
  set(user: User | null) {
    if (!user) this.keepToken('');
    this.user.set(user);
    try {
      if (user) sessionStorage.setItem('temple-user', JSON.stringify(user));
      else sessionStorage.removeItem('temple-user');
    } catch {
      /* lasts until reload */
    }
  }
}
