import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Screen } from '../core/base';
import type { Temple } from '../core/models';
import { DateField, TextField } from '../shared/forms';
import { Icon } from '../shared/icon';
import { LoadingButton } from '../shared/loading-button';
import { PlaceMap } from '../shared/place-map';

/** What the website says about the temple itself. */
@Component({
  selector: 'app-admin-temple-details',
  imports: [FormsModule, TextField, DateField, Icon, LoadingButton, PlaceMap],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './temple-details.html',
})
export class AdminTempleDetails extends Screen {
  draft = signal<Temple>(structuredClone(this.db.temple));
  mapUrl = signal(this.draft().mapUrl);
  /** The map appears only for links that name the place. */
  hasMap = computed(() => {
    const link = this.mapUrl().trim();
    if (!URL.canParse(link)) return false;
    const { searchParams } = new URL(link);
    return !!(searchParams.get('cid') || searchParams.get('query'));
  });

  addHours() {
    const row = { label: { ta: '', en: '' }, from: '', to: '' };
    this.draft.update((temple) => ({ ...temple, hours: [...temple.hours, row] }));
  }
  removeHours(index: number) {
    this.draft.update((temple) => ({
      ...temple,
      hours: temple.hours.filter((_, other) => other !== index),
    }));
  }
  async save() {
    const temple = structuredClone({ ...this.draft(), mapUrl: this.mapUrl() });
    if (await this.act(() => this.api.saveTemple(temple), this.t('saved')))
      this.draft.set(structuredClone(this.db.temple));
  }
}
