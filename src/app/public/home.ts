import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { Screen } from '../core/base';
import { Art } from '../shared/art';
import { Icon } from '../shared/icon';
import { Count, Reveal } from '../shared/motion';
import { PlaceMap } from '../shared/place-map';
import { PHOTOS } from '../shared/photos';

@Component({
  selector: 'app-home',
  imports: [RouterLink, Art, Icon, Reveal, Count, PlaceMap],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:scroll)': 'parallax()' },
  templateUrl: './home.html',
})
export class Home extends Screen {
  readonly hero = PHOTOS.night;
  /** The outline of styles/ornaments/arch.svg, which cuts the photograph. */
  readonly arch =
    'M0 500V206A56 56 0 0 1 26 118A58 58 0 0 1 86 58A52 52 0 0 1 152 28C172 26 188 18 200 0C212 18 228 26 248 28A52 52 0 0 1 314 58A58 58 0 0 1 374 118A56 56 0 0 1 400 206V500Z';
  private banner = viewChild<ElementRef<HTMLElement>>('banner');
  /** The first few pictures of the photo gallery. */
  photos = computed(() => this.db.pictures.filter((picture) => picture.gallery).slice(0, 4));
  private host: HTMLElement = inject(ElementRef).nativeElement;
  private still =
    typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  today = this.api.now().slice(0, 10);
  notices = computed(() => this.db.announcements.filter((n) => n.active && !n.urgent));
  urgent = computed(() => this.db.announcements.filter((n) => n.active && n.urgent));
  upcoming = computed(() =>
    this.db.festivals.filter(
      (f) => f.status === 'published' && f.dates.some((d) => d.date >= this.today),
    ),
  );
  /** The next festival that has not started yet and takes bookings. */
  next = computed(() => {
    const open = this.upcoming().filter((f) => f.dates.some((d) => d.open));
    return open.find((f) => f.dates[0].date > this.today) ?? open[0];
  });
  days = computed(() =>
    this.next()
      .dates.filter((d) => d.date >= this.today)
      .map((d) => {
        const slots = this.db.slots.filter(
          (x) => x.festivalId === this.next().id && x.date === d.date,
        );
        const total = slots.reduce((n, x) => n + x.capacity, 0);
        const left = slots
          .filter((x) => this.rules.slotState(this.db, x, this.api.now()) === 'open')
          .reduce((n, x) => n + this.rules.placesLeft(this.db, x), 0);
        return { date: d.date, left, pct: total ? 100 - (left / total) * 100 : 100 };
      }),
  );
  isOpen(id: string) {
    return this.db.slots.some(
      (s) =>
        s.festivalId === id &&
        ['open', 'full'].includes(this.rules.slotState(this.db, s, this.api.now())),
    );
  }
  /** The words that follow the number in "344 places left", so the number can be animated on its own. */
  leftText() {
    return ' ' + this.t('left', '').trim();
  }
  countdown() {
    const first = this.next().dates.find((d) => d.date >= this.today)!.date;
    const days = Math.round((Date.parse(first) - Date.parse(this.today)) / 864e5);
    return days === 0 ? this.t('today') : days === 1 ? this.t('tomorrow') : this.t('inDays', days);
  }
  /** Moves the hero photograph more slowly than the page. */
  parallax() {
    if (!this.still && window.scrollY < 1200)
      this.banner()?.nativeElement.style.setProperty('--scroll', `${window.scrollY}px`);
  }
  scrollOn() {
    this.host
      .querySelector('.hero')
      ?.nextElementSibling?.scrollIntoView({ behavior: this.still ? 'auto' : 'smooth' });
  }
}
