import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { PHOTOS, PhotoName, photoUrl } from './photos';

/** The photographic banner at the top of inner public pages. */
@Component({
  selector: 'app-page-head', changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<img [src]="url()" alt="" decoding="async">
    <div class="in"><i class="rule"></i><h1 tabindex="-1">{{ heading() }}</h1>@if (line()) { <p>{{ line() }}</p> }<ng-content /></div>
    <small>© {{ credit().by }} · {{ credit().licence }}</small>`,
  host: { class: 'pagehead' },
})
export class PageHead {
  heading = input.required<string>(); line = input(''); photo = input<PhotoName>('vimana');
  url = computed(() => photoUrl(this.photo()));
  credit = computed(() => PHOTOS[this.photo()]);
}
