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
  festival = computed(() =>
    this.db.festivals.find(
      (festival) => festival.id === this.id() && festival.status === 'published',
    ),
  );
  /** The first date that has not passed, until the devotee picks another. */
  day = linkedSignal(() => {
    const dates = this.festival()?.dates ?? [];
    return (dates.find((day) => day.date >= this.api.now().slice(0, 10)) ?? dates[0])?.date ?? '';
  });
  shareLines = computed(() => {
    const festival = this.festival();
    if (!festival) return [];
    const days = festival.dates.map((day) => this.i18n.shortDate(day.date));
    return [
      this.localText(festival.name),
      this.localText(this.db.temple.name),
      days.length > 1 ? `${days[0]} – ${days.at(-1)}` : days[0],
      `${location.origin}${location.pathname}#/festivals/${festival.id}`,
    ];
  });
  slots(date: string) {
    return this.db.slots
      .filter((slot) => slot.festivalId === this.id() && slot.date === date)
      .sort((a, b) => a.start.localeCompare(b.start))
      .map((slot) => {
        const left = this.rules.placesLeft(this.db, slot);
        return {
          ...slot,
          state: this.rules.slotState(this.db, slot, this.api.now()) as Key,
          left,
          pct: 100 - (left / slot.capacity) * 100,
        };
      });
  }
  canBook() {
    return this.festival()!.dates.some((day) =>
      this.slots(day.date).some((slot) => slot.state === 'open'),
    );
  }
}
