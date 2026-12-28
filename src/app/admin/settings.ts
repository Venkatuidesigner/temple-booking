import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Auth } from '../core/auth';
import { Screen } from '../core/base';
import type { Role, User } from '../core/models';
@Component({
  selector: 'app-admin-settings', imports: [FormsModule], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<h1>{{ t('settings') }}</h1>@if (error()) { <p class="err" role="alert">{{ error() }}</p> }
  <form class="panel" novalidate (ngSubmit)="save()"><div class="grid2"><label>{{ t('maxPeople') }}<input type="number" min="1" id="m1" name="m1" [(ngModel)]="s().maxPeople"></label><label>{{ t('cancelHours') }}<input type="number" min="0" id="m2" name="m2" [(ngModel)]="s().cancelHours"></label><label>{{ t('retention') }}<input type="number" min="1" id="m3" name="m3" [(ngModel)]="s().retentionDays"></label><label class="tick"><input type="checkbox" name="m4" [(ngModel)]="s().servicesEnabled"><span>{{ t('servOn') }}</span></label></div><button class="btn" [disabled]="busy()">{{ t('save') }}</button></form>
  <section class="panel"><h2>{{ t('users') }}</h2><ul class="rows">@for (u of db.users; track u.id) { <li [class.inactive]="!u.active"><span class="avatar">{{ u.name.charAt(0) }}</span><span class="grow"><b>{{ u.name }}</b> {{ t($any('r_' + u.role)) }}@if (!u.active) { , {{ t('inactive') }} }</span>@if (may(u)) { <button class="btn line" type="button" [disabled]="busy()" (click)="flip(u)">{{ t(u.active ? 'turnOff' : 'turnOn') }}</button> }</li> }</ul>
    <form class="dline" novalidate (ngSubmit)="add()"><label>{{ t('name') }}<input id="un" name="un" [(ngModel)]="name"></label><label>{{ t('role') }}<select id="ur" name="ur" [(ngModel)]="role"><option value="staff">{{ t('r_staff') }}</option>@if (auth.is('super')) { <option value="admin">{{ t('r_admin') }}</option> }</select></label><button class="btn" [disabled]="busy()">{{ t('addUser') }}</button></form></section>
  <section class="panel danger"><h2>{{ t('reset') }}</h2><p>{{ t('resetLine') }}</p><button class="btn stop" type="button" (click)="dlg.showModal()">{{ t('reset') }}</button></section>
  <dialog #dlg><p>{{ t('resetLine') }}</p><div class="row"><button class="btn stop" type="button" (click)="reset()">{{ t('reset') }}</button><button class="btn line" type="button" (click)="dlg.close()">{{ t('close') }}</button></div></dialog>`,
})
export class AdminSettings extends Screen {
  auth = inject(Auth); dlg = viewChild.required<ElementRef<HTMLDialogElement>>('dlg');
  s = computed(() => ({ ...this.db.settings })); name = signal(''); role = signal<Role>('staff');
  /** Temple administrators manage staff only; nobody can switch off their own account. */
  may(u: User) { return u.id !== this.auth.user()?.id && (this.auth.is('super') || u.role === 'staff'); }
  save() { return this.act(() => this.api.saveSettings({ ...this.s() }), this.t('saved')); }
  flip(u: User) { return this.act(() => this.api.saveUser({ ...u, active: !u.active }), this.t('saved')); }
  async add() { if (await this.act(() => this.api.saveUser({ id: 'u' + crypto.randomUUID().slice(0, 8), name: this.name().trim(), role: this.role(), active: true }), this.t('saved'))) this.name.set(''); }
  async reset() { this.dlg().nativeElement.close(); await this.api.reset(); this.toast.show(this.t('saved')); }
}
