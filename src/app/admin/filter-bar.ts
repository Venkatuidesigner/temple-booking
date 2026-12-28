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
    this.withAll(this.db.festivals.map((f) => ({ value: f.id, label: this.localText(f.name) }))),
  );
  dates = computed(() =>
    this.withAll(
      this.page()
        .dates()
        .map((d) => ({ value: d, label: this.i18n.shortDate(d) })),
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
    this.withAll(this.page().statuses.map((s) => ({ value: s, label: this.t(`s_${s}`) }))),
  );

  private withAll(options: SelectOption[]): SelectOption[] {
    return [{ value: '', label: this.t('all') }, ...options];
  }
}
