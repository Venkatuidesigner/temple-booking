import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { TempleApi } from '../core/temple-api';

/** A picture from the Pictures page, with its credit. Festivals refer to it by id. */
@Component({
  selector: 'app-art',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './art.html',
  styleUrl: './art.scss',
})
export class Art {
  private api = inject(TempleApi);
  type = input.required<string>();
  picture = computed(() => this.api.db()?.pictures.find((picture) => picture.id === this.type()));
}
