import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Screen } from '../core/base';
import { PhoneField, Radio, RadioGroup, TextField } from '../shared/forms';
import { LoadingButton } from '../shared/loading-button';
import { Icon } from '../shared/icon';
import { Reveal } from '../shared/motion';
import { PageHead } from '../shared/page-head';
@Component({
  selector: 'app-services',
  imports: [
    FormsModule,
    Icon,
    Reveal,
    PageHead,
    TextField,
    PhoneField,
    Radio,
    RadioGroup,
    LoadingButton,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './services.html',
})
export class Services extends Screen {
  openId = signal('');
  date = signal('');
  name = signal('');
  mobile = signal('');
  ref = signal('');
  private key = '';
  list = computed(() =>
    this.db.settings.servicesEnabled ? this.db.services.filter((service) => service.enabled) : [],
  );
  left(id: string, date: string) {
    return this.rules.serviceLeft(this.db, id, date);
  }
  start(id: string) {
    this.key = crypto.randomUUID();
    this.openId.set(id);
    this.date.set('');
    this.ref.set('');
    this.error.set('');
  }
  async book() {
    const booked = await this.act(() =>
      this.api.bookService({
        key: this.key,
        serviceId: this.openId(),
        date: this.date(),
        name: this.name(),
        mobile: this.mobile().replace(/\s/g, ''),
      }),
    );
    if (!booked) return;
    this.ref.set(booked.value.ref);
    void this.alerts.success(this.t('servDone', booked.value.ref));
  }
}
