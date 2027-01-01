import { Directive, booleanAttribute, effect, input, signal } from '@angular/core';

/**
 * Shows a spinner in the button that was pressed while its work is running, and disables it.
 * Buttons that share the same busy flag are all disabled, but only the pressed one spins.
 */
@Directive({
  selector: 'button[appLoading]',
  host: {
    '[class.loading]': 'appLoading() && pressed()',
    '[attr.aria-busy]': 'appLoading() && pressed() ? true : null',
    '[disabled]': 'disabled() || appLoading()',
    '(click)': 'press()',
  },
})
export class LoadingButton {
  appLoading = input.required<boolean>();
  disabled = input(false, { transform: booleanAttribute });
  pressed = signal(false);

  constructor() {
    effect(() => {
      if (!this.appLoading()) this.pressed.set(false);
    });
  }
  press() {
    this.pressed.set(true);
    // The press may not start anything, for example when the form has an error.
    setTimeout(() => {
      if (!this.appLoading()) this.pressed.set(false);
    });
  }
}
