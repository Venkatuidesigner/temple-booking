import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Access } from '../core/access';
import { Auth } from '../core/auth';
import { Screen } from '../core/base';
import type { User } from '../core/models';
import { TextField } from '../shared/forms';
import { LoadingButton } from '../shared/loading-button';
import { PageHead } from '../shared/page-head';

@Component({
  selector: 'app-login',
  imports: [FormsModule, TextField, LoadingButton, PageHead],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './login.html',
})
export class Login extends Screen {
  auth = inject(Auth);
  private access = inject(Access);
  private router = inject(Router);
  denied = input<string>();
  /** Set when the server ended the sign-in. */
  ended = input<string>();
  username = signal('');
  password = signal('');

  role(user: User) {
    const role = this.rules.roleOf(this.db, user);
    return role ? this.localText(role.name) : '';
  }
  async signIn() {
    const done = await this.act(() => this.api.signIn(this.username(), this.password()));
    if (!done) {
      this.password.set('');
      return;
    }
    this.auth.set(done.value);
    void this.router.navigate([this.access.home()]);
  }
}
