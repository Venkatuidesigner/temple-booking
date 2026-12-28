import { ChangeDetectionStrategy, Component, ElementRef, computed, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Screen } from '../core/base';
import { Checkbox, TextField } from '../shared/forms';
import { LoadingButton } from '../shared/loading-button';
@Component({
  selector: 'app-admin-settings',
  imports: [FormsModule, TextField, Checkbox, LoadingButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './settings.html',
})
export class AdminSettings extends Screen {
  dlg = viewChild.required<ElementRef<HTMLDialogElement>>('dlg');
  s = computed(() => ({ ...this.db.settings }));
  save() {
    return this.act(() => this.api.saveSettings({ ...this.s() }), this.t('saved'));
  }
  async reset() {
    await this.act(() => this.api.reset(), this.t('saved'));
    this.dlg().nativeElement.close();
  }
}
