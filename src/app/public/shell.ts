import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ViewportScroller } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Screen } from '../core/base';
import { Brand } from '../shared/brand';
import { Icon } from '../shared/icon';

@Component({
  selector: 'app-public',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon, Brand],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'public', '(window:scroll)': 'onScroll()' },
  templateUrl: './shell.html',
})
export class PublicShell extends Screen {
  constructor() {
    super();
    inject(ViewportScroller).setOffset([0, 72]); // anchor links stop below the sticky header
  }
  scrolled = signal(false);
  onScroll() {
    this.scrolled.set(window.scrollY > 24);
  }
}
