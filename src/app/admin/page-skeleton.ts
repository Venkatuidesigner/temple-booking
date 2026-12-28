import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { I18n } from '../core/i18n';
import { Skeleton, SkeletonBlock } from '../shared/skeleton';

/** Skeleton of a whole admin page, made of blocks. With `frame`, the side menu is outlined too. */
@Component({
  selector: 'app-page-skeleton',
  imports: [Skeleton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'status',
    '[attr.aria-label]': "i18n.t('loading')",
    '[class.sk-framed]': 'frame()',
  },
  templateUrl: './page-skeleton.html',
  styleUrl: './page-skeleton.scss',
})
export class PageSkeleton {
  i18n = inject(I18n);
  blocks = input.required<SkeletonBlock[]>();
  frame = input(false);
}
