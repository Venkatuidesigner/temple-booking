import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Trail } from './trail';
import { PHOTOS, PhotoName, photoUrl } from './photos';

/** The photographic banner at the top of inner public pages. */
@Component({
  selector: 'app-page-head',
  imports: [Trail],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './page-head.html',
  host: { class: 'pagehead' },
})
export class PageHead {
  heading = input.required<string>();
  /** Shorter name for the Home / … trail, when the heading does not match the menu. */
  page = input('');
  line = input('');
  photo = input<PhotoName>('vimana');
  url = computed(() => photoUrl(this.photo()));
  credit = computed(() => PHOTOS[this.photo()]);
}
