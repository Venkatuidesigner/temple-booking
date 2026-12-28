import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Screen } from '../core/base';
import { Icon } from '../shared/icon';
import { Reveal } from '../shared/motion';
import { PageHead } from '../shared/page-head';
@Component({
  selector: 'app-services', imports: [FormsModule, Icon, Reveal, PageHead], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-page-head photo="colonnade" [heading]="t('services')" [line]="list().length ? t('servLine') : ''" />
  <section class="band"><div class="in">
  @if (!list().length) { <div class="empty"><app-icon name="lotus" /><p class="lead">{{ t('servOff') }}</p></div> } @else { <div class="servgrid">
    @for (s of list(); track s.id; let k = $index) { <article class="serv" [class.open]="openId() === s.id" [appReveal]="k">
      <header><span class="seal"><app-icon name="lotus" /></span><h2>{{ b(s.name) }}</h2></header>
      <p class="sub">{{ b(s.desc) }}</p>
      <p class="price">{{ s.contribution ? t('atTemple', s.contribution) : t('noFee') }}</p>
      <p class="chips">@for (d of s.dates; track d) { <span [class.full]="left(s.id, d) <= 0">{{ i.shortDate(d) }}</span> }</p>
      @if (openId() !== s.id) { <button class="btn line" type="button" (click)="start(s.id)">{{ t('bookServ') }}<app-icon name="arrow" /></button> }
      @else if (ref()) { <div class="success small" role="status"><div class="seal" aria-hidden="true"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M14 27l8 8 16-17"/></svg></div><p class="ok">{{ t('servDone', ref()) }}</p></div> }
      @else { <form class="enter" novalidate (ngSubmit)="book()">
        <div class="choice dates" role="radiogroup" [attr.aria-label]="t('chooseDate')">@for (d of s.dates; track d) { <label [class.off]="left(s.id, d) <= 0"><input type="radio" name="d" [value]="d" [disabled]="left(s.id, d) <= 0" [(ngModel)]="date"><span><b>{{ i.day(d) }}</b>{{ i.month(d) }}<small>{{ left(s.id, d) > 0 ? t('left', left(s.id, d)) : t('full') }}</small></span></label> }</div>
        <label class="field" for="sn">{{ t('name') }}<input id="sn" name="n" autocomplete="name" [(ngModel)]="name"></label><label class="field" for="sm">{{ t('mobile') }}<input id="sm" name="m" type="tel" inputmode="numeric" [(ngModel)]="mobile"></label>
        @if (error()) { <p class="err" role="alert">{{ error() }}</p> }
        <div class="next"><button class="btn" [class.loading]="busy()" [disabled]="busy() || !date()">{{ busy() ? t('saving') : t('confirm') }}</button><button class="btn line" type="button" (click)="openId.set('')">{{ t('close') }}</button></div></form> }
    </article> } </div> }
  </div></section>`,
})
export class Services extends Screen {
  openId = signal(''); date = signal(''); name = signal(''); mobile = signal(''); ref = signal(''); private key = '';
  list = computed(() => (this.db.settings.servicesEnabled ? this.db.services.filter(s => s.enabled) : []));
  left(id: string, d: string) { return this.R.serviceLeft(this.db, id, d); }
  start(id: string) { this.key = crypto.randomUUID(); this.openId.set(id); this.date.set(''); this.ref.set(''); this.error.set(''); }
  async book() { const r = await this.act(() => this.api.bookService({ key: this.key, serviceId: this.openId(), date: this.date(), name: this.name(), mobile: this.mobile().replace(/\s/g, '') })); if (r) this.ref.set(r.value.ref); }
}
