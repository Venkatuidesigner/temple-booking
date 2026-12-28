import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Screen } from '../core/base';
import { Icon } from '../shared/icon';

@Component({
  selector: 'app-admin-audit', imports: [FormsModule, Icon], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<h1>{{ t('audit') }}</h1>
  <div class="panel"><label class="searchbox">{{ t('search') }}<span><app-icon name="search" /><input type="search" id="aq" [(ngModel)]="q"></span></label></div>
  <div class="panel flush tablewrap"><table class="stack"><thead><tr><th>{{ t('when') }}</th><th>{{ t('who') }}</th><th>{{ t('action') }}</th><th>{{ t('target') }}</th><th>{{ t('before') }}</th><th>{{ t('after') }}</th></tr></thead><tbody>
    @for (a of list(); track $index) { <tr><td [attr.data-label]="t('when')">{{ i.dateTime(a.at) }}</td><td [attr.data-label]="t('who')">{{ a.who }}</td><td [attr.data-label]="t('action')"><span class="pill">{{ a.action }}</span></td><td [attr.data-label]="t('target')">{{ a.target }}</td><td class="sub" [attr.data-label]="t('before')">{{ a.before }}</td><td [attr.data-label]="t('after')">{{ a.after }}</td></tr> }
    @empty { <tr><td colspan="6"><div class="empty"><app-icon name="history" />{{ t('noData') }}</div></td></tr> }</tbody></table></div>`,
})
export class AdminAudit extends Screen {
  q = signal('');
  list = computed(() => { const q = this.q().trim().toLowerCase(); return this.db.audit.filter(a => !q || [a.who, a.action, a.target, a.before, a.after].some(v => v.toLowerCase().includes(q))).slice(0, 200); });
}
