import { ChangeDetectionStrategy, Component, inject, input, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { I18n } from '../core/i18n';
import { Checkbox, SelectField, TextField } from '../shared/forms';

/**
 * The filters above a list: a name, one dropdown, and if needed a switch that also shows
 * what is hidden.
 *
 *   <app-list-filter [choiceLabel]="t('role')" [choices]="roles()" [allLabel]="t('showAllUsers')"
 *     [(name)]="name" [(choice)]="role" [(all)]="all" />
 */
@Component({
  selector: 'app-list-filter',
  imports: [FormsModule, TextField, SelectField, Checkbox],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'card card-body' },
  templateUrl: './list-filter.html',
})
export class ListFilter {
  i18n = inject(I18n);
  nameLabel = input.required<string>();
  nameExample = input('');
  choiceLabel = input.required<string>();
  choices = input.required<{ value: string; label: string }[]>();
  /** Leave out when the list hides nothing. */
  allLabel = input('');
  name = model('');
  choice = model('');
  all = model(false);
}
