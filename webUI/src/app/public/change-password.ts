import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Access } from '../core/access';
import { Auth } from '../core/auth';
import { Screen } from '../core/base';
import { TextField } from '../shared/forms';
import { LoadingButton } from '../shared/loading-button';
import { PageHead } from '../shared/page-head';

/** For anyone signed in, gate staff included, so it sits outside the administration. */
@Component({
  selector: 'app-change-password',
  imports: [FormsModule, RouterLink, TextField, LoadingButton, PageHead],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './change-password.html',
})
export class ChangePassword extends Screen {
  auth = inject(Auth);
  access = inject(Access);
  private router = inject(Router);
  current = signal('');
  next = signal('');
  again = signal('');

  async save() {
    const done = await this.act(async () => {
      if (this.next() !== this.again()) throw new this.rules.RuleError('password_match');
      await this.api.changePassword(this.current(), this.next());
    }, this.t('passwordChanged'));
    if (done) void this.router.navigateByUrl(this.access.home());
  }
}
