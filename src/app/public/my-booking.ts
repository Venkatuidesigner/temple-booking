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
import { Trail } from '../shared/trail';
import { PageHead } from '../shared/page-head';
import { SlotPicker } from '../shared/slot-picker';
import { Ticket } from '../shared/ticket';
import { ForgotRef } from './forgot-ref';

@Component({
  selector: 'app-my-booking',
  imports: [
    FormsModule,
    Ticket,
    Icon,
    PageHead,
    TextField,
    PhoneField,
    LoadingButton,
    Trail,
    SlotPicker,
    ForgotRef,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './my-booking.html',
})
export class MyBooking extends Screen {
  ask = viewChild.required<ElementRef<HTMLDialogElement>>('ask');
  ref = signal('');
  mobile = signal('');
  found = signal('');
  forgot = signal(false);
  changing = signal(false);
  newDate = signal('');
  newSlot = signal('');
  bk = computed(() => this.db.bookings.find((b) => b.ref === this.found()));
  slot = computed(() => this.db.slots.find((s) => s.id === this.bk()?.slotId));
  festival = computed(() => this.db.festivals.find((f) => f.id === this.bk()?.festivalId));
  until = computed(() => this.R.cancelDeadline(this.db, this.slot()!));
  canCancel = computed(
    () =>
      !!this.bk() &&
      ['pending', 'confirmed'].includes(this.bk()!.status) &&
      this.api.now() <= this.until(),
  );
  async find() {
    const r = await this.act(() => this.api.find(this.ref(), this.mobile().replace(/\s/g, '')));
    if (r) this.show(r.value.ref);
  }
  show(ref: string) {
    this.found.set(ref);
    this.forgot.set(false);
    window.scrollTo(0, 0);
  }
  startChange() {
    this.error.set('');
    this.newSlot.set('');
    this.newDate.set('');
    this.changing.set(true);
    window.scrollTo(0, 0);
    setTimeout(() => document.getElementById('changeTitle')?.focus());
  }
  async saveChange() {
    const { ref, mobile } = this.bk()!;
    const saved = await this.act(
      () => this.api.changeMine(ref, mobile, this.newSlot()),
      this.t('timeChanged'),
    );
    if (saved) this.changing.set(false);
    window.scrollTo(0, 0);
  }
  async cancel() {
    await this.act(() => this.api.cancelMine(this.found(), this.bk()!.mobile), this.t('cancelled'));
    this.ask().nativeElement.close();
  }
}
