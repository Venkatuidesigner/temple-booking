import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Screen } from '../core/base';
import type { Key } from '../core/strings';
import { Icon } from '../shared/icon';
import { PageHead } from '../shared/page-head';

/** Draft wording. The temple has to check it before the site goes live. */
@Component({
  selector: 'app-privacy',
  imports: [Icon, PageHead],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './privacy.html',
})
export class Privacy extends Screen {
  readonly parts: { title: Key; text: Key }[] = [
    { title: 'pvCollect', text: 'pvCollectText' },
    { title: 'pvUse', text: 'pvUseText' },
    { title: 'pvKeep', text: 'pvKeepText' },
    { title: 'pvShare', text: 'pvShareText' },
    { title: 'pvBrowser', text: 'pvBrowserText' },
    { title: 'pvRights', text: 'pvRightsText' },
  ];
}
