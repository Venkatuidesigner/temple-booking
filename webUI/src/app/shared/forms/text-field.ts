import {
  booleanAttribute,
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  numberAttribute,
  viewChild,
} from '@angular/core';
import { Icon, IconName } from '../icon';
import { TypedControl, formControl, nextId } from './control';

/** Text box with its label. Set `rows` for a multi-line box, or type="number" to get numbers back. */
@Component({
  selector: 'app-text-field',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'field' },
  providers: [formControl(() => TextField)],
  templateUrl: './text-field.html',
  styleUrl: './field.scss',
})
export class TextField extends TypedControl<string | number> implements AfterViewInit {
  label = input('');
  hint = input('');
  inputId = input(nextId());
  /** Marks the label with a star. The screens and booking rules do the checking. */
  required = input(false, { transform: booleanAttribute });
  name = input('');
  type = input<'text' | 'number' | 'email' | 'search' | 'password'>('text');
  rows = input(0, { transform: numberAttribute });
  icon = input<IconName>();
  autocomplete = input('');
  autocapitalize = input('');
  /** Which keyboard a phone shows. */
  inputmode = input('');
  maxlength = input<string | number>();
  min = input<string | number>();
  invalid = input(false);
  /** Read out instead of a visible label. */
  ariaLabel = input('');
  private box = viewChild<ElementRef<HTMLInputElement | HTMLTextAreaElement>>('box');

  ngAfterViewInit() {
    this.show();
  }
  override writeValue(value: string | number | null) {
    super.writeValue(value);
    this.show();
  }
  typed(text: string) {
    if (this.type() !== 'number') this.update(text);
    else this.update(text === '' ? null : Number(text));
  }
  focus() {
    this.box()?.nativeElement.focus();
  }

  /** Only values from outside are written to the box; rewriting while typing would move the cursor. */
  private show() {
    const box = this.box()?.nativeElement;
    if (box) box.value = String(this.value() ?? '');
  }
}
