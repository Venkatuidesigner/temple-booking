import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Screen } from '../core/base';
import { Art } from '../shared/art';
import { Icon } from '../shared/icon';
import { Reveal } from '../shared/motion';
import { PageHead } from '../shared/page-head';

@Component({
  selector: 'app-festivals', imports: [RouterLink, Art, Icon, Reveal, PageHead], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-page-head photo="gopuram" [heading]="t('upcoming')" [line]="t('ordinary')" />
    <section class="band"><div class="in">
    <ul class="events">@for (f of list(); track f.id; let k = $index) { <li [appReveal]="k"><a [routerLink]="['/festivals', f.id]">
      <figure><app-art [type]="f.art" /><span class="datebadge"><b>{{ i.day(f.dates[0].date) }}</b>{{ i.month(f.dates[0].date) }}</span></figure>
      <div class="info">
        <span class="tag {{ isOpen(f.id) ? 'confirmed' : 'pending' }}">{{ isOpen(f.id) ? t('bookable') : t('noBookingYet') }}</span>
        <h2>{{ b(f.name) }}</h2>
        <p class="when"><app-icon name="calendar" />{{ i.shortDate(f.dates[0].date) }}@if (f.dates.length > 1) { – {{ i.shortDate(f.dates[f.dates.length - 1].date) }} }</p>
        <p class="sub">{{ b(f.desc) }}</p>
        <span class="more">{{ t('details') }}<app-icon name="arrow" /></span>
      </div></a></li> } @empty { <li class="empty"><app-icon name="festival" />{{ t('noData') }}</li> }</ul></div></section>`,
})
export class Festivals extends Screen {
  list = computed(() => this.db.festivals.filter(f => f.status === 'published' && f.dates.some(d => d.date >= this.api.now().slice(0, 10))));
  isOpen(id: string) { return this.db.slots.some(s => s.festivalId === id && ['open', 'full'].includes(this.R.slotState(this.db, s, this.api.now()))); }
}
