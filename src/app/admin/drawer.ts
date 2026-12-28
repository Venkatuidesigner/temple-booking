import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import { I18n } from '../core/i18n';

let count = 0;

/**
 * Side panel with a title and a close icon (Bootstrap off-canvas on a native dialog).
 *
 *   <app-drawer #panel [heading]="t('addUser')">
 *     <form class="offcanvas-body">… <div class="drawer-foot">buttons</div></form>
 *   </app-drawer>
 */
@Component({
  selector: 'app-drawer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' }, // takes no room on the page
  templateUrl: './drawer.html',
})
export class Drawer {
  i18n = inject(I18n);
  heading = input.required<string>();
  closed = output();
  readonly titleId = `drawer-${++count}`;
  private dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  open() {
    this.dialog().nativeElement.showModal();
  }
  close() {
    this.dialog().nativeElement.close();
  }
  /** A click on the dialog element itself is a click on the dimmed area around the panel. */
  closeOnBackdrop(event: Event) {
    // No return value: an Angular handler that returns false cancels the click.
    if (event.target === this.dialog().nativeElement) this.close();
  }
}
