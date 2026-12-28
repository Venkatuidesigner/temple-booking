import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
@Component({
  selector: 'app-qty',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './qty.html',
  styleUrl: './qty.scss',
})
export class Qty {
  value = model.required<number>();
  max = input.required<number>();
  less = input('');
  more = input('');
}
