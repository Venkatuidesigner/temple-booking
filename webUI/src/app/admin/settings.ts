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
  resetDialog = viewChild<ElementRef<HTMLDialogElement>>('resetDialog');
  private saved = computed(() => this.db.settings);
  /** What is typed here stays until the settings themselves change. */
  draft = computed(() => ({ ...this.saved() }));
  save() {
    return this.act(() => this.api.saveSettings({ ...this.draft() }), this.t('saved'));
  }
  async reset() {
    await this.act(async () => this.api.reset?.(), this.t('saved'));
    this.resetDialog()?.nativeElement.close();
  }
}
