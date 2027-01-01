import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Screen } from '../core/base';
import { Art } from '../shared/art';
import { Icon } from '../shared/icon';
import { Reveal } from '../shared/motion';
import { PageHead } from '../shared/page-head';

@Component({
  selector: 'app-festivals',
  imports: [RouterLink, Art, Icon, Reveal, PageHead],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './festivals.html',
})
export class Festivals extends Screen {
  list = computed(() =>
    this.db.festivals.filter(
      (festival) =>
        festival.status === 'published' &&
        festival.dates.some((day) => day.date >= this.api.now().slice(0, 10)),
    ),
  );
  isOpen(id: string) {
    return this.db.slots.some(
      (slot) =>
        slot.festivalId === id &&
        ['open', 'full'].includes(this.rules.slotState(this.db, slot, this.api.now())),
    );
  }
}
