import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
@Component({
  selector: 'app-qty', changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<button type="button" (click)="value.set(value() - 1)" [disabled]="value() <= 1" [attr.aria-label]="less()">−</button>
    <output aria-live="polite">{{ value() }}</output>
    <button type="button" (click)="value.set(value() + 1)" [disabled]="value() >= max()" [attr.aria-label]="more()">+</button>`,
  styles: `:host{display:inline-flex;align-items:center;gap:8px;padding:6px;border-radius:999px;background:var(--tint)} button{width:56px;height:56px;border-radius:50%;border:2px solid var(--main);background:var(--card);color:var(--main);font-size:30px;line-height:1;cursor:pointer;transition:transform .15s,background-color .2s,color .2s} button:hover:not(:disabled){background:var(--fill);border-color:var(--fill);color:#fff} button:active:not(:disabled){transform:scale(.9)} button:disabled{border-color:var(--line);color:var(--soft);cursor:default} output{min-width:56px;text-align:center;font-size:34px;font-weight:700}`,
})
export class Qty { value = model.required<number>(); max = input.required<number>(); less = input(''); more = input(''); }
