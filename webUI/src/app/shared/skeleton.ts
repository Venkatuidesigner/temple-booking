import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  numberAttribute,
} from '@angular/core';

/** One group of grey boxes. Sizes are CSS lengths. */
export interface SkeletonBlock {
  rows?: number;
  columns?: number;
  height?: string;
  width?: string;
  gap?: string;
  /** Boxes never get narrower than this; on a small screen they wrap instead. */
  minWidth?: string;
}

/**
 * Reusable CSS-only skeleton: grey boxes in rows and columns.
 *
 *   <app-skeleton rows="8" columns="5" height="40px" />
 */
@Component({
  selector: 'app-skeleton',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    'aria-hidden': 'true',
    '[style.--columns]': 'columns()',
    '[style.--height]': 'height()',
    '[style.--gap]': 'gap()',
    '[style.--min]': 'minWidth()',
    '[style.width]': 'width()',
  },
  template: '@for (box of boxes(); track box) {<i></i>}',
  styleUrl: './skeleton.scss',
})
export class Skeleton {
  rows = input(1, { transform: numberAttribute });
  columns = input(1, { transform: numberAttribute });
  height = input('20px');
  width = input('100%');
  gap = input('12px');
  minWidth = input('0px');
  boxes = computed(() => Array.from({ length: this.rows() * this.columns() }, (_, index) => index));
}
