import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Screen } from '../core/base';
import { Icon } from '../shared/icon';
import { Reveal } from '../shared/motion';
@Component({
  selector: 'app-admin-notices', imports: [FormsModule, Icon, Reveal], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<h1>{{ t('notices') }}</h1><form class="panel" novalidate (ngSubmit)="add()"><div class="grid2"><label>{{ t('textTa') }}<textarea id="n1" name="n1" rows="2" [(ngModel)]="ta"></textarea></label><label>{{ t('textEn') }}<textarea id="n2" name="n2" rows="2" [(ngModel)]="en"></textarea></label></div><label class="tick"><input type="checkbox" name="u" [(ngModel)]="urgent"><span>{{ t('urgent') }}</span></label>@if (error()) { <p class="err" role="alert">{{ error() }}</p> }<button class="btn" [disabled]="busy()"><app-icon name="megaphone" />{{ t('addNotice') }}</button></form>
  <ul class="noticelist">@for (n of db.announcements; track n.id; let k = $index) { <li class="panel" [class.urgent]="n.urgent" [class.hidden]="!n.active" [appReveal]="k"><span class="bubble"><app-icon [name]="n.urgent ? 'alert' : 'megaphone'" /></span><p>{{ b(n.text) }}<br><small>{{ i.shortDate(n.date) }}@if (n.urgent) { , {{ t('urgent') }} }@if (!n.active) { , {{ t('hidden') }} }</small></p><button class="btn line" type="button" [disabled]="busy()" (click)="act(toggle(n.id), t('saved'))">{{ t(n.active ? 'hide' : 'show') }}</button></li> }</ul>`,
})
export class AdminNotices extends Screen {
  ta = signal(''); en = signal(''); urgent = signal(false);
  async add() { const r = await this.act(() => this.api.saveAnnouncement({ id: 'n' + crypto.randomUUID().slice(0, 8), date: this.api.now().slice(0, 10), active: true, urgent: this.urgent(), text: { ta: this.ta(), en: this.en() } }), this.t('saved')); if (r) { this.ta.set(''); this.en.set(''); this.urgent.set(false); } }
  toggle(id: string) { return () => { const n = this.db.announcements.find(x => x.id === id)!; return this.api.saveAnnouncement({ ...n, active: !n.active }); }; }
}
