import { ChangeDetectionStrategy, Component, ElementRef, computed, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Screen } from '../core/base';
import { Icon } from '../shared/icon';
import { PageHead } from '../shared/page-head';
import { Ticket } from '../shared/ticket';
@Component({
  selector: 'app-my-booking', imports: [FormsModule, Ticket, Icon, PageHead], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `@if (!found()) { <app-page-head photo="vimana" [heading]="t('findTitle')" [line]="t('findLine')" /> }
  <section class="band"><div class="in narrow">
  @if (!found()) {
    <form class="sheet lift" novalidate (ngSubmit)="find()">
      <label class="field" for="ref">{{ t('ref') }}<input id="ref" name="ref" autocapitalize="characters" autocomplete="off" placeholder="OAT-" [(ngModel)]="ref"></label>
      <label class="field" for="mob">{{ t('mobile') }}<input id="mob" name="mob" type="tel" inputmode="numeric" [(ngModel)]="mobile"></label>
      @if (error()) { <p class="err" role="alert">{{ error() }}</p> }
      <div class="next"><button class="btn big" [class.loading]="busy()" [disabled]="busy()"><app-icon name="search" />{{ busy() ? t('saving') : t('find') }}</button></div><p class="hintbox">{{ t('tryIt', 'OAT-DEMO2', '9000000001') }}</p>
    </form>
  } @else {
    <h1 class="center">{{ t('myBooking') }}</h1><app-ticket [ref]="found()" />
    @if (error()) { <p class="err" role="alert">{{ error() }}</p> }
    <div class="row noprint after">@if (canCancel()) { <button class="btn line" type="button" (click)="ask.showModal()">{{ t('cancelBk') }}</button> }<button class="btn line" type="button" (click)="found.set(''); error.set('')">{{ t('another') }}</button></div>
    @if (canCancel()) { <p class="sub noprint">{{ t('cancelUntil', i.dateTime(until())) }}</p> }
  }
  <dialog #ask><div class="empty"><app-icon name="alert" /><p>{{ t('cancelAsk') }}</p></div><div class="row center"><button class="btn stop" type="button" (click)="cancel()">{{ t('cancelBk') }}</button><button class="btn line" type="button" (click)="ask.close()">{{ t('keep') }}</button></div></dialog>
  </div></section>`,
})
export class MyBooking extends Screen {
  ask = viewChild.required<ElementRef<HTMLDialogElement>>('ask');
  ref = signal(''); mobile = signal(''); found = signal('');
  private bk = computed(() => this.db.bookings.find(b => b.ref === this.found()));
  until = computed(() => this.R.cancelDeadline(this.db, this.db.slots.find(s => s.id === this.bk()!.slotId)!));
  canCancel = computed(() => !!this.bk() && ['pending', 'confirmed'].includes(this.bk()!.status) && this.api.now() <= this.until());
  async find() { const r = await this.act(() => this.api.find(this.ref(), this.mobile().replace(/\s/g, ''))); if (r) this.found.set(r.value.ref); }
  async cancel() { this.ask().nativeElement.close(); await this.act(() => this.api.cancelMine(this.found(), this.bk()!.mobile), this.t('cancelled')); }
}
