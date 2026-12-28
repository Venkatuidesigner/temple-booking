import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Screen } from '../core/base';
import { PhoneField, TextField } from '../shared/forms';
import { LoadingButton } from '../shared/loading-button';
import { Icon } from '../shared/icon';
import { PageHead } from '../shared/page-head';
import { Ticket } from '../shared/ticket';
@Component({
  selector: 'app-my-booking',
  imports: [FormsModule, Ticket, Icon, PageHead, TextField, PhoneField, LoadingButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './my-booking.html',
})
export class MyBooking extends Screen {
  ask = viewChild.required<ElementRef<HTMLDialogElement>>('ask');
  ref = signal('');
  mobile = signal('');
  found = signal('');
  private bk = computed(() => this.db.bookings.find((b) => b.ref === this.found()));
  until = computed(() =>
    this.R.cancelDeadline(
      this.db,
      this.db.slots.find((s) => s.id === this.bk()!.slotId)!,
    ),
  );
  canCancel = computed(
    () =>
      !!this.bk() &&
      ['pending', 'confirmed'].includes(this.bk()!.status) &&
      this.api.now() <= this.until(),
  );
  async find() {
    const r = await this.act(() => this.api.find(this.ref(), this.mobile().replace(/\s/g, '')));
    if (r) this.found.set(r.value.ref);
  }
  async cancel() {
    await this.act(() => this.api.cancelMine(this.found(), this.bk()!.mobile), this.t('cancelled'));
    this.ask().nativeElement.close();
  }
}
