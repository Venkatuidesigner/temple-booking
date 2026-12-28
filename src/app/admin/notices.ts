import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Screen } from '../core/base';
import type { Announcement } from '../core/models';
import { Checkbox, TextField } from '../shared/forms';
import { LoadingButton } from '../shared/loading-button';
import { Icon } from '../shared/icon';
import { Reveal } from '../shared/motion';
import { Drawer } from './drawer';
@Component({
  selector: 'app-admin-notices',
  imports: [FormsModule, Icon, Reveal, TextField, Checkbox, LoadingButton, Drawer],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './notices.html',
})
export class AdminNotices extends Screen {
  private panel = viewChild.required(Drawer);
  adding = signal(false);
  ta = signal('');
  en = signal('');
  urgent = signal(false);
  open() {
    this.error.set('');
    this.ta.set('');
    this.en.set('');
    this.urgent.set(false);
    this.adding.set(true);
    this.panel().open();
  }
  closed() {
    this.adding.set(false);
    this.error.set('');
  }
  async add() {
    const r = await this.act(
      () =>
        this.api.saveAnnouncement({
          id: 'n' + crypto.randomUUID().slice(0, 8),
          date: this.api.now().slice(0, 10),
          active: true,
          urgent: this.urgent(),
          text: { ta: this.ta(), en: this.en() },
        }),
      this.t('saved'),
    );
    if (r) this.panel().close();
  }
  async toggle(notice: Announcement) {
    if (notice.active && !(await this.alerts.confirm(this.t('askHide'), this.t('hide')))) return;
    await this.act(
      () => this.api.saveAnnouncement({ ...notice, active: !notice.active }),
      this.t('saved'),
    );
  }
}
