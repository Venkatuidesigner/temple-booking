import { Directive, Type, computed, forwardRef, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

/** Registers a component as a form control, so it works with ngModel and reactive forms. */
export const formControl = (component: () => Type<unknown>) => ({
  provide: NG_VALUE_ACCESSOR,
  useExisting: forwardRef(component),
  multi: true,
});

let count = 0;
/** An id for controls that were not given one. */
export const nextId = () => `field-${++count}`;

/** The part of ControlValueAccessor that is the same for every control. */
@Directive()
export abstract class Control<T> implements ControlValueAccessor {
  readonly value = signal<T | null>(null);
  readonly disabled = signal(false);
  private changed: (value: T | null) => void = () => {};
  protected touched: () => void = () => {};

  writeValue(value: T | null) {
    this.value.set(value);
  }
  registerOnChange(fn: (value: T | null) => void) {
    this.changed = fn;
  }
  registerOnTouched(fn: () => void) {
    this.touched = fn;
  }
  setDisabledState(disabled: boolean) {
    this.disabled.set(disabled);
  }

  /** Call when the user changes the value. */
  protected update(value: T | null) {
    this.value.set(value);
    this.changed(value);
  }
}

/** A control the user types into: one placeholder at rest, and an example once the cursor is in it. */
@Directive()
export abstract class TypedControl<T> extends Control<T> {
  placeholder = input('');
  focusPlaceholder = input('');
  readonly focused = signal(false);
  readonly shownPlaceholder = computed(
    () => (this.focused() && this.focusPlaceholder()) || this.placeholder(),
  );

  blurred() {
    this.focused.set(false);
    this.touched();
  }
}
