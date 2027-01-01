import { ChangeDetectionStrategy, Component, computed, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Screen } from '../core/base';
import type { Announcement } from '../core/models';
import { Checkbox, TextField } from '../shared/forms';
import { LoadingButton } from '../shared/loading-button';
import { Icon } from '../shared/icon';
import { Reveal } from '../shared/motion';
import { Drawer } from './drawer';
import { ListFilter } from './list-filter';
@Component({
  selector: 'app-admin-notices',
  imports: [FormsModule, ListFilter, Icon, Reveal, TextField, Checkbox, LoadingButton, Drawer],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './notices.html',
})
export class AdminNotices extends Screen {
  private panel = viewChild.required(Drawer);
  adding = signal(false);
  textTa = signal('');
  textEn = signal('');
  urgent = signal(false);
  open() {
    this.error.set('');
    this.textTa.set('');
    this.textEn.set('');
    this.urgent.set(false);
    this.adding.set(true);
    this.panel().open();
  }
  closed() {
    this.adding.set(false);
    this.error.set('');
  }
  async add() {
    const added = await this.act(
      () =>
        this.api.saveAnnouncement({
          id: 'n' + crypto.randomUUID().slice(0, 8),
          date: this.api.now().slice(0, 10),
          active: true,
          urgent: this.urgent(),
          text: { ta: this.textTa(), en: this.textEn() },
        }),
      this.t('saved'),
    );
    if (added) this.panel().close();
  }
  nameFilter = signal('');
  choiceFilter = signal('');
  /** Off: only what the website shows now. */
  showAll = signal(false);
  kinds = computed(() => [
    { value: '', label: this.t('all') },
    { value: 'urgent', label: this.t('urgent') },
    { value: 'normal', label: this.t('normal') },
  ]);
  shown = computed(() => {
    const words = this.nameFilter().trim().toLowerCase();
    const kind = this.choiceFilter();
    return this.db.announcements.filter(
      (notice) =>
        (this.showAll() || notice.active) &&
        (!kind || (kind === 'urgent') === notice.urgent) &&
        (notice.text.en.toLowerCase().includes(words) || notice.text.ta.includes(words)),
    );
  });

  async toggle(notice: Announcement) {
    if (notice.active && !(await this.alerts.confirm(this.t('askHide'), this.t('hide')))) return;
    await this.act(
      () => this.api.saveAnnouncement({ ...notice, active: !notice.active }),
      this.t('saved'),
    );
  }
}
