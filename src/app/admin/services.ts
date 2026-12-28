import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Screen } from '../core/base';
import { Icon } from '../shared/icon';
import { Reveal } from '../shared/motion';
@Component({
  selector: 'app-admin-services', imports: [FormsModule, Icon, Reveal], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<h1>{{ t('services') }}</h1>@if (!db.settings.servicesEnabled) { <p class="err">{{ t('servOff') }}</p> }@if (error()) { <p class="err" role="alert">{{ error() }}</p> }
  <div class="servadmin">@for (s of list(); track s.id; let k = $index) { <form class="panel" novalidate (ngSubmit)="save(s)" [appReveal]="k"><div class="head"><h2><app-icon name="lotus" />{{ b(s.name) }}</h2><span class="tag {{ s.enabled ? 'confirmed' : 'cancelled' }}">{{ t(s.enabled ? 'open' : 'closed') }}</span></div><div class="dline"><label>{{ t('contribution') }} (₹)<input type="number" min="0" name="c" [id]="s.id + 'c'" [(ngModel)]="s.contribution"></label><label>{{ t('perDay') }}<input type="number" min="1" name="p" [id]="s.id + 'p'" [(ngModel)]="s.capacity"></label><label class="tick"><input type="checkbox" name="e" [(ngModel)]="s.enabled"><span>{{ t('offered') }}</span></label><button class="btn" [disabled]="busy()">{{ t('save') }}</button></div>
    <ul class="datechips">@for (d of s.dates; track d) { <li><span><b>{{ i.shortDate(d) }}</b><span>{{ t('left', R.serviceLeft(db, s.id, d)) }}</span></span></li> }</ul></form> }</div>
  @if (db.serviceBookings.length) { <div class="panel scroll flush"><table class="stack"><thead><tr><th>{{ t('ref') }}</th><th>{{ t('services') }}</th><th>{{ t('date') }}</th><th>{{ t('name') }}</th><th>{{ t('mobile') }}</th></tr></thead><tbody>@for (x of db.serviceBookings; track x.ref) { <tr><td class="mono" [attr.data-label]="t('ref')">{{ x.ref }}</td><td [attr.data-label]="t('services')">{{ nameOf(x.serviceId) }}</td><td [attr.data-label]="t('date')">{{ i.shortDate(x.date) }}</td><td [attr.data-label]="t('name')">{{ x.name }}</td><td class="mono" [attr.data-label]="t('mobile')">{{ x.mobile }}</td></tr> }</tbody></table></div> }`,
})
export class AdminServices extends Screen {
  list = computed(() => structuredClone(this.db.services));
  nameOf(id: string) { return this.b(this.db.services.find(s => s.id === id)!.name); }
  save(s: ReturnType<typeof this.list>[number]) { return this.act(() => this.api.saveService({ ...s }), this.t('saved')); }
}
