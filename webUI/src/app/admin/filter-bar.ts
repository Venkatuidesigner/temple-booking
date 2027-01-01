import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Screen } from '../core/base';
import { SelectField, SelectOption } from '../shared/forms';
import type { Filtered } from './filter';

/** Festival, date, time and status drop-downs. The page that uses it owns the chosen values. */
@Component({
  selector: 'app-filter-bar',
  imports: [FormsModule, SelectField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './filter-bar.html',
  styleUrl: './filter-bar.scss',
})
export class FilterBar extends Screen {
  page = input.required<Filtered>();

  festivals = computed(() =>
    this.withAll(
      this.db.festivals.map((festival) => ({
        value: festival.id,
        label: this.localText(festival.name),
      })),
    ),
  );
  dates = computed(() =>
    this.withAll(
      this.page()
        .dates()
        .map((date) => ({ value: date, label: this.i18n.shortDate(date) })),
    ),
  );
  times = computed(() =>
    this.withAll(
      this.page()
        .times()
        .map((time) => ({ value: time, label: this.i18n.time(time) })),
    ),
  );
  statuses = computed(() =>
    this.withAll(
      this.page().statuses.map((status) => ({ value: status, label: this.t(`s_${status}`) })),
    ),
  );

  private withAll(options: SelectOption[]): SelectOption[] {
    return [{ value: '', label: this.t('all') }, ...options];
  }
}
