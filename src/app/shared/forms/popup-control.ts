import {
  Directive,
  ElementRef,
  Injector,
  OnDestroy,
  afterNextRender,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { Control } from './control';

/**
 * A control that is a button opening a panel, such as the date picker and the select.
 * The template needs `#button` with popovertarget, and `#panel` with popover="auto",
 * (beforetoggle)="beforeToggle($event)" and (toggle)="toggled($event)".
 */
@Directive()
export abstract class PopupControl<T> extends Control<T> implements OnDestroy {
  private injector = inject(Injector);
  protected button = viewChild.required<ElementRef<HTMLButtonElement>>('button');
  protected panel = viewChild.required<ElementRef<HTMLElement>>('panel');
  readonly open = signal(false);

  /** Prepare the content just before the panel opens. */
  protected abstract opening(): void;
  /** Runs once the panel is drawn and in place; the control moves the focus here. */
  protected abstract opened(): void;

  /** The panel stays invisible until it has been drawn and placed next to the button. */
  beforeToggle(event: Event) {
    if ((event as ToggleEvent).newState !== 'open') return;
    // The browser gives the focus back to this button on closing. Safari does not focus it on a click.
    this.button().nativeElement.focus({ preventScroll: true });
    this.panel().nativeElement.style.visibility = 'hidden';
    this.opening();
    this.open.set(true);
  }
  toggled(event: Event) {
    if ((event as ToggleEvent).newState !== 'open') {
      this.open.set(false);
      this.stopFollowing();
      this.touched();
      return;
    }
    document.addEventListener('scroll', this.place, true);
    window.addEventListener('resize', this.place);
    this.afterRender(() => {
      this.place();
      this.panel().nativeElement.style.visibility = '';
      this.opened();
    });
  }
  close() {
    this.panel().nativeElement.hidePopover();
  }
  ngOnDestroy() {
    this.stopFollowing();
  }

  protected find(selector: string) {
    return this.panel().nativeElement.querySelector<HTMLElement>(selector);
  }
  protected afterRender(work: () => void) {
    afterNextRender(work, { injector: this.injector });
  }

  /** Below the button when there is room, otherwise above it, and always inside the window. */
  private place = () => {
    const panel = this.panel().nativeElement;
    const button = this.button().nativeElement.getBoundingClientRect();
    panel.style.setProperty('--button-width', `${button.width}px`);
    const { offsetWidth: width, offsetHeight: height } = panel;
    const gap = 6;
    const fitsBelow = button.bottom + gap + height <= window.innerHeight - gap;
    const top = fitsBelow ? button.bottom + gap : button.top - gap - height;
    const lowest = window.innerHeight - height - gap;
    panel.style.top = `${Math.max(gap, Math.min(top, lowest))}px`;
    panel.style.left = `${Math.max(gap, Math.min(button.left, window.innerWidth - width - gap))}px`;
  };
  private stopFollowing() {
    document.removeEventListener('scroll', this.place, true);
    window.removeEventListener('resize', this.place);
  }
}
