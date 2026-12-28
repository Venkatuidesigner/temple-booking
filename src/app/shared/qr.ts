import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import qrcode from 'qrcode-generator';
export function qrCells(text: string): boolean[][] {
  const q = qrcode(0, 'M');
  q.addData(text);
  q.make();
  const n = q.getModuleCount();
  return Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => q.isDark(y, x)));
}
@Component({
  selector: 'app-qr',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './qr.html',
  styleUrl: './qr.scss',
})
export class Qr {
  text = input.required<string>();
  cells = computed(() => qrCells(this.text()));
  path = computed(() =>
    this.cells()
      .flatMap((r, y) => r.map((d, x) => (d ? `M${x} ${y}h1v1h-1z` : '')))
      .join(''),
  );
}
