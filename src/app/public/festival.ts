import { ChangeDetectionStrategy, Component, computed, input, linkedSignal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Screen } from '../core/base';
import type { Key } from '../core/strings';
import { Art } from '../shared/art';
import { Icon } from '../shared/icon';
import { Reveal } from '../shared/motion';
import { Trail } from '../shared/trail';
import { WhatsappLink } from '../shared/whatsapp-link';

@Component({
  selector: 'app-festival',
  imports: [RouterLink, Art, Icon, Reveal, Trail, WhatsappLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './festival.html',
})
export class FestivalPage extends Screen {
  id = input.required<string>();
  f = computed(() => this.db.festivals.find((f) => f.id === this.id() && f.status === 'published'));
  /** The first date that has not passed, until the devotee picks another. */
  day = linkedSignal(() => {
    const d = this.f()?.dates ?? [];
    return (d.find((x) => x.date >= this.api.now().slice(0, 10)) ?? d[0])?.date ?? '';
  });
  shareLines = computed(() => {
    const festival = this.f();
    if (!festival) return [];
    const days = festival.dates.map((d) => this.i.shortDate(d.date));
    return [
      this.b(festival.name),
      this.b(this.db.temple.name),
      days.length > 1 ? `${days[0]} – ${days.at(-1)}` : days[0],
      `${location.origin}${location.pathname}#/festivals/${festival.id}`,
    ];
  });
  slots(date: string) {
    return this.db.slots
      .filter((s) => s.festivalId === this.id() && s.date === date)
      .sort((a, b) => a.start.localeCompare(b.start))
      .map((s) => {
        const left = this.R.placesLeft(this.db, s);
        return {
          ...s,
          state: this.R.slotState(this.db, s, this.api.now()) as Key,
          left,
          pct: 100 - (left / s.capacity) * 100,
        };
      });
  }
  canBook() {
    return this.f()!.dates.some((d) => this.slots(d.date).some((s) => s.state === 'open'));
  }
}
