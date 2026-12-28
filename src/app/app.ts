import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Toast } from './core/base';
import { I18n } from './core/i18n';
import { PageLoading } from './core/page-loading';
import { TempleApi } from './core/temple-api';
import { PageSkeleton } from './admin/page-skeleton';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, PageSkeleton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.page-loading]': 'loadingAdmin()' },
  templateUrl: './app.html',
})
export class App {
  api = inject(TempleApi);
  i18n = inject(I18n);
  toast = inject(Toast);
  page = inject(PageLoading);
  /** Coming from another part of the site, the admin menu is not there yet either. */
  loadingAdmin = computed(() => !this.api.failed() && this.page.active() && !this.page.inAdmin());
  constructor() {
    void this.api.load();
  }
}
