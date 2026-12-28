import { ChangeDetectionStrategy, Component } from '@angular/core';

/** The brand mark: a gopuram in fine lines inside a temple arch. */
@Component({
  selector: 'app-brand', changeDetection: ChangeDetectionStrategy.OnPush, host: { 'aria-hidden': 'true' },
  template: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 45V22C5 11 13 3 24 3s19 8 19 19v23z" opacity=".55"/><path d="M13 39h22M15 39l1-5h16l1 5M17 34l1-5h12l1 5M19 29l1-5h8l1 5M20 24c0-4 2-6 4-6s4 2 4 6M24 18v-5M21 19l-1-3M27 19l1-3M21.500 39v-3.500a2.500 2.500 0 015 0V39"/></svg>`,
  styles: `:host{display:inline-flex;width:var(--brand,42px);height:var(--brand,42px);flex:none} svg{width:100%;height:100%}`,
})
export class Brand {}
