import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Control, formControl, nextId } from './control';

/** Holds the chosen value for the `label[appRadio]` options inside it. */
@Component({
  selector: 'app-radio-group',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'radiogroup', '[attr.aria-label]': 'label()' },
  providers: [formControl(() => RadioGroup)],
  template: '<ng-content />',
})
export class RadioGroup extends Control<unknown> {
  label = input('');
  name = input(nextId());
  choose(value: unknown) {
    this.update(value);
  }
  blurred() {
    this.touched();
  }
}

/** One option. Its content is drawn inside the label, so each page decides how an option looks. */
@Component({
  selector: 'label[appRadio]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './radio.html',
})
export class Radio {
  group = inject(RadioGroup);
  value = input.required<unknown>();
  disabled = input(false);
  /** Read out instead of the content, when the content alone is unclear. */
  optionLabel = input('');
}
