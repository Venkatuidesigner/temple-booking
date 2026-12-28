import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import qrcode from 'qrcode-generator';
export function qrCells(text: string): boolean[][] {
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  const n = q.getModuleCount();
  return Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => q.isDark(y, x)));
}
@Component({
  selector: 'app-qr', changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<svg [attr.viewBox]="'-3 -3 ' + (cells().length + 6) + ' ' + (cells().length + 6)" role="img" [attr.aria-label]="'QR ' + text()" shape-rendering="crispEdges"><rect x="-3" y="-3" width="100%" height="100%" fill="#fff"/><path [attr.d]="path()" fill="#000"/></svg>`,
  styles: `:host{display:block} svg{display:block;width:100%}`,
})
export class Qr {
  text = input.required<string>();
  cells = computed(() => qrCells(this.text()));
  path = computed(() => this.cells().flatMap((r, y) => r.map((d, x) => (d ? `M${x} ${y}h1v1h-1z` : ''))).join(''));
}
