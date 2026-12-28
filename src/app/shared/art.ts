import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { Festival } from '../core/models';
import { PHOTOS, PhotoName, photoUrl } from './photos';

/** A festival's picture. The administrator's choice (gopuram, lamp, kolam) selects one of three photographs. */
const BY_ART: Record<Festival['art'], PhotoName> = { gopuram: 'gopuram', lamp: 'night', kolam: 'mandapam' };

@Component({
  selector: 'app-art', changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<img [src]="url()" alt="" loading="lazy" decoding="async"><small>{{ by() }}</small>`,
  styles: `:host{display:block;position:relative;overflow:hidden;aspect-ratio:8/5;background:#252d4a} img{display:block;width:100%;height:100%;object-fit:cover;transition:scale .8s cubic-bezier(.2,.7,.2,1)} small{position:absolute;right:0;bottom:0;padding:1px 8px;font:11px/1.6 var(--sans);color:#f7f5ef;background:rgb(23 28 53/.66)}`,
})
export class Art {
  type = input.required<Festival['art']>();
  url = computed(() => photoUrl(BY_ART[this.type()]));
  by = computed(() => `© ${PHOTOS[BY_ART[this.type()]].by} · ${PHOTOS[BY_ART[this.type()]].licence}`);
}
