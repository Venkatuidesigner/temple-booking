import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Control, formControl } from './control';

/** On/off switch with its label. */
@Component({
  selector: 'app-checkbox',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [formControl(() => Checkbox)],
  templateUrl: './checkbox.html',
})
export class Checkbox extends Control<boolean> {
  label = input.required<string>();
  name = input('');
  toggled(on: boolean) {
    this.update(on);
  }
  blurred() {
    this.touched();
  }
}
