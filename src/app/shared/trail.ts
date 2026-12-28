import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n } from '../core/i18n';
import { Icon } from './icon';

/**
 * The way back from an inner public page: Home / Festivals / This page.
 *
 *   <app-trail [page]="t('myBooking')" />
 *   <app-trail [page]="localText(festival.name)" [parent]="{ label: t('festivals'), path: '/festivals' }" />
 */
@Component({
  selector: 'app-trail',
  imports: [RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'noprint' },
  template: `
    <nav [attr.aria-label]="i18n.t('youAreHere')">
      <a routerLink="/"><app-icon name="home" />{{ i18n.t('home') }}</a>
      @if (parent(); as up) {
        <i aria-hidden="true">/</i><a [routerLink]="up.path">{{ up.label }}</a>
      }
      <i aria-hidden="true">/</i><span aria-current="page">{{ page() }}</span>
    </nav>
  `,
  styles: `
    :host {
      display: block;
    }
    nav {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0 10px;
      font-size: 15px;
      line-height: 1.5;
    }
    a {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-height: 44px;
      color: inherit;
      font-weight: 600;
      text-decoration: none;
    }
    a:hover {
      text-decoration: underline;
    }
    i,
    span {
      font-style: normal;
      opacity: 0.75;
    }
  `,
})
export class Trail {
  i18n = inject(I18n);
  page = input.required<string>();
  parent = input<{ label: string; path: string }>();
}
