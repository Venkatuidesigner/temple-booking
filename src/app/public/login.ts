import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { Access } from '../core/access';
import { Auth } from '../core/auth';
import { Screen } from '../core/base';
import type { User } from '../core/models';
import { Avatar } from '../shared/avatar';
import { Icon } from '../shared/icon';
import { Reveal } from '../shared/motion';
import { PageHead } from '../shared/page-head';

@Component({
  selector: 'app-login',
  imports: [Avatar, Icon, Reveal, PageHead],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './login.html',
})
export class Login extends Screen {
  auth = inject(Auth);
  private access = inject(Access);
  private router = inject(Router);
  denied = input<string>();
  users = computed(() => this.db.users.filter((u) => u.active));
  role(u: User) {
    const role = this.R.roleOf(this.db, u);
    return role ? this.b(role.name) : '';
  }
  enter(u: User) {
    this.auth.set(u);
    void this.router.navigate([this.access.home()]);
  }
}
