import { ChangeDetectionStrategy, Component, computed, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Screen } from '../core/base';
import type { Booking } from '../core/models';
import { PhoneField, TextField, formatMobile } from '../shared/forms';
import { Icon } from '../shared/icon';
import { LoadingButton } from '../shared/loading-button';

/** Finds bookings by mobile number: ask for the number, check a one-time code, list what is there. */
@Component({
  selector: 'app-forgot-ref',
  imports: [FormsModule, TextField, PhoneField, Icon, LoadingButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './forgot-ref.html',
})
export class ForgotRef extends Screen {
  /** The booking number the visitor picked. */
  chosen = output<string>();
  back = output<void>();

  mobile = signal('');
  code = signal('');
  step = signal<'mobile' | 'code' | 'list'>('mobile');
  demoCode = signal('');
  shownMobile = computed(() => formatMobile(this.mobile()));
  private found = signal<Booking[]>([]);
  bookings = computed(() =>
    this.found()
      .map((booking) => ({
        ...booking,
        // Both can be missing for an old booking whose festival or day was taken off the website.
        festival:
          this.db.festivals.find((festival) => festival.id === booking.festivalId)?.name ??
          this.db.temple.name,
        slot: this.db.slots.find((slot) => slot.id === booking.slotId),
      }))
      .sort((a, b) => b.date.localeCompare(a.date)),
  );

  async send() {
    const sent = await this.act(() => this.api.sendCode(this.mobile()));
    if (!sent) return;
    this.demoCode.set(sent.value ?? '');
    this.code.set('');
    this.step.set('code');
    this.focus('otp');
  }
  async check() {
    const result = await this.act(() =>
      this.api.findByMobile(this.mobile(), this.code().replace(/\s/g, '')),
    );
    if (!result) return;
    this.found.set(result.value);
    this.step.set('list');
    this.focus('yourBookings');
  }
  private focus(id: string) {
    setTimeout(() => document.getElementById(id)?.focus());
  }
}
