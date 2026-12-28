import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Screen } from '../core/base';
import { Art } from '../shared/art';
import { Icon } from '../shared/icon';
import { Count, Reveal } from '../shared/motion';
import { PHOTOS } from '../shared/photos';

@Component({
  selector: 'app-home', imports: [RouterLink, Art, Icon, Reveal, Count], changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:scroll)': 'parallax()' },
  template: `
  @for (n of urgent(); track n.id) { <p class="alert" role="alert"><app-icon name="alert" />{{ b(n.text) }}</p> }
  <section class="hero" #hero>
    <div class="backdrop" aria-hidden="true"><img src="images/hero.jpg" alt="" fetchpriority="high"></div>
    <div class="glow" aria-hidden="true"></div>
    <svg class="ornament" viewBox="0 0 400 640" aria-hidden="true"><path d="M20 640V250C20 120 100 20 200 20s180 100 180 230v390"/><path d="M46 640V256C46 140 114 50 200 50s154 90 154 206v384"/><circle cx="200" cy="20" r="6"/></svg>
    <div class="in words">
      <p class="eyebrow"><i></i>{{ b(db.temple.place) }}</p>
      <h1>{{ b(db.temple.name) }}</h1>
      <p class="second" [attr.lang]="i.lang() === 'ta' ? 'en' : 'ta'">{{ db.temple.name[i.lang() === 'ta' ? 'en' : 'ta'] }}</p>
      <p class="lead">{{ t('devotion') }}</p>
      <div class="row">
        <a class="btn big gold" routerLink="/book">{{ t('bookVisit') }}<app-icon name="arrow" /></a>
        <a class="btn big ghost" routerLink="/temple">{{ t('explore') }}</a>
        <a class="textlink" routerLink="/my-booking"><app-icon name="ticket" />{{ t('checkBooking') }}</a>
      </div>
    </div>
    @if (next(); as f) {
      <a class="soon" [routerLink]="['/festivals', f.id]"><span>{{ t('nextFest') }}</span><b>{{ b(f.name) }}</b><em>{{ countdown() }}</em><app-icon name="arrow" /></a>
    }
    <a class="scrollcue" href="#heritage" (click)="$event.preventDefault(); scrollOn()"><span>{{ t('scroll') }}</span><i></i></a>
    <small class="credit">© {{ photos.hero.by }} · {{ photos.hero.licence }}</small>
  </section>

  <section class="band heritage" id="heritage"><div class="in">
    <header appReveal><p class="eyebrow dark"><i></i>{{ t('heritage') }}</p><h2>{{ t('hTitle') }}</h2><p class="lead">{{ t('hIntro') }}</p></header>
    <figure class="tall arch" appReveal="1"><img src="images/night.jpg" alt="" loading="lazy"><figcaption>© {{ photos.night.by }} · {{ photos.night.licence }}</figcaption></figure>
    <figure class="wide" appReveal="2"><img src="images/horses.jpg" alt="" loading="lazy"><figcaption>© {{ photos.horses.by }} · {{ photos.horses.licence }}</figcaption></figure>
    <ol class="story">
      <li appReveal="0"><b>01</b><div><h3>{{ t('h1Title') }}</h3><p>{{ t('h1') }}</p></div></li>
      <li appReveal="1"><b>02</b><div><h3>{{ t('h2Title') }}</h3><p>{{ t('h2') }}</p></div></li>
      <li appReveal="2"><b>03</b><div><h3>{{ t('h3Title') }}</h3><p>{{ t('h3') }}</p></div></li>
    </ol>
    <p class="source"><a href="https://en.wikipedia.org/wiki/Ranganathaswamy_Temple,_Srirangam" target="_blank" rel="noopener">{{ t('source') }}</a></p>
  </div></section>

  @if (next(); as f) {
    <section class="band night"><img class="wash" src="images/hall.jpg" alt="" loading="lazy"><div class="in split">
      <div appReveal><p class="eyebrow"><i></i>{{ t('nextFest') }}</p><h2>{{ b(f.name) }}</h2><p>{{ b(f.desc) }}</p><a class="more" [routerLink]="['/festivals', f.id]">{{ t('details') }}<app-icon name="arrow" /></a></div>
      <ul class="days" [attr.aria-label]="t('placesOn')">@for (d of days(); track d.date; let k = $index) {
        <li [appReveal]="k"><a [routerLink]="['/book', f.id]" [queryParams]="{ date: d.date }"><span>{{ i.weekday(d.date) }}</span><b>{{ i.day(d.date) }}</b><span>{{ i.month(d.date) }}</span>
          <em>@if (d.left) { <strong [appCount]="d.left"></strong>{{ leftText() }} } @else { {{ t('full') }} }</em><i class="meter"><i [style.width.%]="d.pct"></i></i></a></li> }
      </ul>
    </div></section>
  }

  <section class="band"><div class="in">
    <header class="sectionhead" appReveal><h2 class="title">{{ t('upcoming') }}</h2><a class="more" routerLink="/festivals">{{ t('viewAll') }}<app-icon name="arrow" /></a></header>
    <ul class="events three">@for (f of upcoming().slice(0, 3); track f.id; let k = $index) { <li [appReveal]="k"><a [routerLink]="['/festivals', f.id]">
      <figure><app-art [type]="f.art" /><span class="datebadge"><b>{{ i.day(f.dates[0].date) }}</b>{{ i.month(f.dates[0].date) }}</span></figure>
      <div class="info"><span class="tag {{ isOpen(f.id) ? 'confirmed live' : 'pending' }}">{{ isOpen(f.id) ? t('bookable') : t('noBookingYet') }}</span>
        <h3>{{ b(f.name) }}</h3><p class="sub">{{ b(f.desc) }}</p><span class="more">{{ t('details') }}<app-icon name="arrow" /></span></div></a></li> }</ul>
  </div></section>

  <section class="band how-band"><div class="in"><h2 class="title" appReveal>{{ t('howTitle') }}</h2>
    <ol class="how">
      <li appReveal="0"><app-icon name="calendar" /><h3>{{ t('how1') }}</h3><p>{{ t('how1d') }}</p></li>
      <li appReveal="1"><app-icon name="users" /><h3>{{ t('how2') }}</h3><p>{{ t('how2d', db.settings.maxPeople) }}</p></li>
      <li appReveal="2"><app-icon name="qr" /><h3>{{ t('how3') }}</h3><p>{{ t('how3d') }}</p></li>
    </ol></div></section>

  <section class="band tint"><div class="in split top editorial">
    <div appReveal><h2 class="title">{{ t('notices') }}</h2><ul class="notes">@for (n of notices(); track n.id) { <li><time><b>{{ i.day(n.date) }}</b>{{ i.month(n.date) }}</time><p>{{ b(n.text) }}</p></li> }</ul></div>
    <div class="sheet" appReveal="1"><h2>{{ t('openHours') }}</h2><dl class="facts">@for (h of db.temple.hours; track h.from) { <div><dt>{{ b(h.label) }}</dt><dd>{{ i.time(h.from) }} – {{ i.time(h.to) }}</dd></div> }
      <div><dt>{{ t('address') }}</dt><dd>{{ b(db.temple.address) }}<br><a [href]="db.temple.mapUrl" target="_blank" rel="noopener">{{ t('openMap') }}</a></dd></div>
      <div><dt>{{ t('phone') }}</dt><dd>{{ db.temple.phone }}</dd></div></dl></div>
  </div></section>`,
})
export class Home extends Screen {
  readonly photos = PHOTOS;
  private hero = viewChild<ElementRef<HTMLElement>>('hero');
  private host: HTMLElement = inject(ElementRef).nativeElement;
  private still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  today = this.api.now().slice(0, 10);
  notices = computed(() => this.db.announcements.filter(n => n.active && !n.urgent));
  urgent = computed(() => this.db.announcements.filter(n => n.active && n.urgent));
  upcoming = computed(() => this.db.festivals.filter(f => f.status === 'published' && f.dates.some(d => d.date >= this.today)));
  /** The next festival that has not started yet and takes bookings. */
  next = computed(() => { const open = this.upcoming().filter(f => f.dates.some(d => d.open)); return open.find(f => f.dates[0].date > this.today) ?? open[0]; });
  days = computed(() => this.next().dates.filter(d => d.date >= this.today).map(d => {
    const s = this.db.slots.filter(x => x.festivalId === this.next().id && x.date === d.date), total = s.reduce((n, x) => n + x.capacity, 0);
    const left = s.filter(x => this.R.slotState(this.db, x, this.api.now()) === 'open').reduce((n, x) => n + this.R.placesLeft(this.db, x), 0);
    return { date: d.date, left, pct: total ? 100 - left / total * 100 : 100 };
  }));
  isOpen(id: string) { return this.db.slots.some(s => s.festivalId === id && ['open', 'full'].includes(this.R.slotState(this.db, s, this.api.now()))); }
  /** The words that follow the number in "344 places left", so the number can be animated on its own. */
  leftText() { return ' ' + this.t('left', '').trim(); }
  countdown() {
    const first = this.next().dates.find(d => d.date >= this.today)!.date;
    const n = Math.round((Date.parse(first) - Date.parse(this.today)) / 864e5);
    return n === 0 ? this.t('today') : n === 1 ? this.t('tomorrow') : this.t('inDays', n);
  }
  /** Moves the hero photograph more slowly than the page. */
  parallax() { if (!this.still && window.scrollY < 1200) this.hero()?.nativeElement.style.setProperty('--scroll', `${window.scrollY}px`); }
  scrollOn() { this.host.querySelector('#heritage')?.scrollIntoView({ behavior: this.still ? 'auto' : 'smooth' }); }
}
