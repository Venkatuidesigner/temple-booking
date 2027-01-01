import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  signal,
  viewChild,
} from '@angular/core';
import { Screen } from '../core/base';
import { Icon } from '../shared/icon';
import { PageHead } from '../shared/page-head';

/** The pictures marked "Show in photo gallery" on the admin Pictures page. */
@Component({
  selector: 'app-gallery',
  imports: [Icon, PageHead],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './gallery.html',
})
export class Gallery extends Screen {
  private viewer = viewChild.required<ElementRef<HTMLDialogElement>>('viewer');
  photos = computed(() => this.db.pictures.filter((picture) => picture.gallery));
  at = signal(0);
  photo = computed(() => this.photos()[this.at()]);

  open(index: number) {
    this.at.set(index);
    this.viewer().nativeElement.showModal();
  }
  /** Goes round: after the last photo comes the first. */
  move(step: number) {
    const count = this.photos().length;
    this.at.update((index) => (index + step + count) % count);
  }
}
