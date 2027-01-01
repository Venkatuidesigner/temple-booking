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
      (f) => f.status === 'published' && f.dates.some((d) => d.date >= this.api.now().slice(0, 10)),
    ),
  );
  isOpen(id: string) {
    return this.db.slots.some(
      (s) =>
        s.festivalId === id &&
        ['open', 'full'].includes(this.rules.slotState(this.db, s, this.api.now())),
    );
  }
}
