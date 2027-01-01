import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { I18n } from '../core/i18n';

/**
 * The place in a Google Maps link, as a map inside the page. Shows nothing when the link names
 * no place. Use: <app-place-map [link]="db.temple.mapUrl" />
 */
@Component({
  selector: 'app-place-map',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (address(); as src) {
      <iframe
        [src]="src"
        [title]="i18n.t('mapTitle')"
        loading="lazy"
        referrerpolicy="no-referrer"
        allowfullscreen
      ></iframe>
    }
  `,
  styles: `
    :host {
      display: block;
    }
    iframe {
      display: block;
      width: 100%;
      height: 280px;
      border: 1px solid var(--line);
      border-radius: var(--r-md);
    }
  `,
})
export class PlaceMap {
  i18n = inject(I18n);
  private sanitizer = inject(DomSanitizer);
  link = input.required<string>();

  address = computed(() => {
    if (!URL.canParse(this.link())) return null;
    const from = new URL(this.link()).searchParams;
    const query = new URLSearchParams({ hl: this.i18n.lang(), output: 'embed' });
    // A link holds either Google's number for a known place (cid) or words to search for.
    if (from.get('cid')) query.set('cid', from.get('cid')!);
    else if (from.get('query')) query.set('q', from.get('query')!);
    else return null;
    // Safe to trust: the site is fixed and the place is encoded as a parameter.
    return this.sanitizer.bypassSecurityTrustResourceUrl(`https://www.google.com/maps?${query}`);
  });
}
