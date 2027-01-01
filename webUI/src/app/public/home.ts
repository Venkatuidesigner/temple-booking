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
  readonly hero = PHOTOS.hero;
  private banner = viewChild<ElementRef<HTMLElement>>('banner');
  /** The first few pictures of the photo gallery. */
  photos = computed(() => this.db.pictures.filter((picture) => picture.gallery).slice(0, 4));
  private host: HTMLElement = inject(ElementRef).nativeElement;
  private still =
    typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  today = this.api.now().slice(0, 10);
  notices = computed(() =>
    this.db.announcements.filter((notice) => notice.active && !notice.urgent),
  );
  urgent = computed(() => this.db.announcements.filter((notice) => notice.active && notice.urgent));
  upcoming = computed(() =>
    this.db.festivals.filter(
      (festival) =>
        festival.status === 'published' && festival.dates.some((day) => day.date >= this.today),
    ),
  );
  /** The next festival that has not started yet and takes bookings. */
  next = computed(() => {
    const open = this.upcoming().filter((festival) => festival.dates.some((day) => day.open));
    return open.find((festival) => festival.dates[0].date > this.today) ?? open[0];
  });
  days = computed(() =>
    this.next()
      .dates.filter((day) => day.date >= this.today)
      .map((day) => {
        const slots = this.db.slots.filter(
          (slot) => slot.festivalId === this.next().id && slot.date === day.date,
        );
        const total = slots.reduce((total, slot) => total + slot.capacity, 0);
        const left = slots
          .filter((slot) => this.rules.slotState(this.db, slot, this.api.now()) === 'open')
          .reduce((total, slot) => total + this.rules.placesLeft(this.db, slot), 0);
        return { date: day.date, left, pct: total ? 100 - (left / total) * 100 : 100 };
      }),
  );
  isOpen(id: string) {
    return this.db.slots.some(
      (slot) =>
        slot.festivalId === id &&
        ['open', 'full'].includes(this.rules.slotState(this.db, slot, this.api.now())),
    );
  }
  /** The words that follow the number in "344 places left", so the number can be animated on its own. */
  leftText() {
    return ' ' + this.t('left', '').trim();
  }
  countdown() {
    const first = this.next().dates.find((day) => day.date >= this.today)!.date;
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
