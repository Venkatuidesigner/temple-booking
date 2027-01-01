import {
  booleanAttribute,
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  viewChild,
} from '@angular/core';
import { TypedControl, formControl, nextId } from './control';
import { formatMobile, mobileDigits } from './phone';

/** Indian mobile number: shows "+91 98765 43210", gives the form the plain ten digits. */
@Component({
  selector: 'app-phone-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'field' },
  providers: [formControl(() => PhoneField)],
  templateUrl: './phone-field.html',
  styleUrls: ['./field.scss', './phone-field.scss'],
})
export class PhoneField extends TypedControl<string> implements AfterViewInit {
  label = input('');
  hint = input('');
  inputId = input(nextId());
  /** Marks the label with a star. The screens and booking rules do the checking. */
  required = input(false, { transform: booleanAttribute });
  name = input('');
  invalid = input(false);
  private box = viewChild.required<ElementRef<HTMLInputElement>>('box');
  private ready = false;

  ngAfterViewInit() {
    this.ready = true;
    this.show();
  }
  override writeValue(value: string | null) {
    super.writeValue(mobileDigits(value ?? ''));
    this.show();
  }
  typed() {
    const box = this.box().nativeElement;
    const cursor = box.selectionStart ?? box.value.length;
    const atEnd = cursor === box.value.length;
    const before = box.value.slice(0, cursor).replace(/\D/g, '').length;
    this.update(mobileDigits(box.value));
    this.show();
    // Keep the cursor after the same digit; the space sits after the fifth.
    const place = atEnd ? box.value.length : before + (before > 5 ? 1 : 0);
    box.setSelectionRange(place, place);
  }

  private show() {
    if (this.ready) this.box().nativeElement.value = formatMobile(this.value() ?? '');
  }
}
