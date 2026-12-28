import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Toast } from './core/base';
import { I18n } from './core/i18n';
import { TempleApi } from './core/temple-api';

@Component({
  selector: 'app-root', imports: [RouterOutlet], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (api.db()) { <router-outlet /> }
    @else {
      <div class="boot" role="status">
        <p>{{ i.t(api.failed() ? 'loadFail' : 'loading') }}</p>
        @if (!api.failed()) { <div class="skeleton" aria-hidden="true"><i></i><i></i><i></i></div> }
      </div>
    }
    <div class="toast" role="status" [class.on]="toast.text()">{{ toast.text() }}</div>`,
})
export class App {
  api = inject(TempleApi); i = inject(I18n); toast = inject(Toast);
  constructor() { void this.api.load(); }
}
