import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { Auth } from '../core/auth';
import { Screen } from '../core/base';
import type { User } from '../core/models';
import type { Key } from '../core/strings';
import { Icon } from '../shared/icon';
import { Reveal } from '../shared/motion';
import { PageHead } from '../shared/page-head';

@Component({
  selector: 'app-login', imports: [Icon, Reveal, PageHead], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-page-head photo="hall" [heading]="t('loginTitle')" [line]="t('loginLine')" />
  <section class="band"><div class="in narrow">
  @if (denied() && auth.user(); as u) { <p class="err" role="alert">{{ t('denied', t(role(u))) }}</p> }
  <ul class="people">@for (u of users(); track u.id; let k = $index) { <li [appReveal]="k"><button type="button" (click)="enter(u)">
    <span class="avatar">{{ u.name.charAt(0) }}</span><span class="who"><b>{{ u.name }}</b><small>{{ t(role(u)) }}</small></span><app-icon name="arrow" /></button></li> }</ul></div></section>`,
})
export class Login extends Screen {
  auth = inject(Auth); private router = inject(Router); denied = input<string>();
  users = computed(() => this.db.users.filter(u => u.active));
  role(u: User) { return ('r_' + u.role) as Key; }
  enter(u: User) { this.auth.set(u); void this.router.navigate([u.role === 'staff' ? '/gate' : '/admin']); }
}
