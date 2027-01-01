import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { I18n } from '../core/i18n';
import { Icon } from './icon';

/** Opens WhatsApp with the message ready; the visitor picks who gets it. */
@Component({
  selector: 'app-whatsapp-link',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a class="btn line" [href]="address()" target="_blank" rel="noopener"
      ><app-icon name="share" />{{ i18n.t('whatsapp') }}</a
    >
  `,
})
export class WhatsappLink {
  i18n = inject(I18n);
  lines = input.required<string[]>();
  address = computed(() => 'https://wa.me/?text=' + encodeURIComponent(this.lines().join('\n')));
}
