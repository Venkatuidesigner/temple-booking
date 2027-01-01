import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { I18n } from '../../core/i18n';
import { Icon } from '../icon';
import { formControl, nextId } from './control';
import { PopupControl } from './popup-control';

export interface SelectOption {
  value: string;
  label: string;
}
/** Shorter lists are quicker to read than to search. */
const SEARCH_FROM = 6;

/**
 * Drop-down list with a search box.
 *
 *   <app-select-field [label]="t('role')" [options]="roles()" [(ngModel)]="role" />
 */
@Component({
  selector: 'app-select-field',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'field' },
  providers: [formControl(() => SelectField)],
  templateUrl: './select-field.html',
  styleUrls: ['./field.scss', './popup.scss', './select-field.scss'],
})
export class SelectField extends PopupControl<string> {
  i18n = inject(I18n);
  label = input.required<string>();
  options = input.required<SelectOption[]>();
  inputId = input(nextId());
  required = input(false, { transform: booleanAttribute });
  placeholder = input('');

  search = signal('');
  /** Position, in the filtered list, of the option the arrow keys are on. */
  at = signal(0);
  searchable = computed(() => this.options().length >= SEARCH_FROM);
  chosen = computed(() => this.options().find((option) => option.value === this.value()));
  shown = computed(() => {
    const words = this.search().trim().toLowerCase();
    return this.options().filter((option) => option.label.toLowerCase().includes(words));
  });
  activeId = computed(() => (this.shown().length ? `${this.inputId()}-option-${this.at()}` : null));

  pick(option: SelectOption) {
    this.update(option.value);
    this.close();
  }
  typed(text: string) {
    this.search.set(text);
    this.at.set(0);
  }
  key(event: KeyboardEvent) {
    const last = this.shown().length - 1;
    if (event.key === 'Enter' || (event.key === ' ' && !this.searchable())) {
      event.preventDefault(); // Enter must not submit the form around the list
      const option = this.shown()[this.at()];
      if (option) this.pick(option);
      return;
    }
    if (event.key === 'Tab') return this.close();
    if (event.key === 'ArrowDown') this.moveTo(event, Math.min(this.at() + 1, last));
    else if (event.key === 'ArrowUp') this.moveTo(event, Math.max(this.at() - 1, 0));
    else if (event.key === 'Home' && !this.searchable()) this.moveTo(event, 0);
    else if (event.key === 'End' && !this.searchable()) this.moveTo(event, last);
  }
  private moveTo(event: Event, position: number) {
    event.preventDefault();
    this.at.set(Math.max(position, 0));
    this.afterRender(() => this.find('.active')?.scrollIntoView({ block: 'nearest' }));
  }

  protected opening() {
    this.search.set('');
    this.at.set(
      Math.max(
        0,
        this.options().findIndex((option) => option.value === this.value()),
      ),
    );
  }
  protected opened() {
    this.find('.active')?.scrollIntoView({ block: 'nearest' });
    this.find('input, .list')?.focus({ preventScroll: true });
  }
}
