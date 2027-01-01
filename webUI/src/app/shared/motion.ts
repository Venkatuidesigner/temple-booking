import { Directive, ElementRef, OnDestroy, OnInit, effect, inject, input } from '@angular/core';

const still = () =>
  typeof matchMedia !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Fades an element up the first time it scrolls into view. The number staggers siblings. */
@Directive({ selector: '[appReveal]' })
export class Reveal implements OnInit, OnDestroy {
  appReveal = input<number | string>('');
  private el: HTMLElement = inject(ElementRef).nativeElement;
  private io?: IntersectionObserver;
  ngOnInit() {
    if (still() || typeof IntersectionObserver !== 'function') return;
    this.el.style.setProperty('--d', `${Math.min(Number(this.appReveal()) || 0, 8) * 70}ms`);
    this.el.classList.add('rv');
    this.io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          this.el.classList.add('shown');
          this.io?.disconnect();
        }
      },
      { rootMargin: '0px 0px -6% 0px' },
    );
    this.io.observe(this.el);
  }
  ngOnDestroy() {
    this.io?.disconnect();
  }
}

/** Counts from the previous number to the new one. */
@Directive({ selector: '[appCount]' })
export class Count implements OnDestroy {
  appCount = input.required<number>();
  private el: HTMLElement = inject(ElementRef).nativeElement;
  private shown = 0;
  private frame = 0;
  private timer = 0;
  constructor() {
    effect(() => {
      const target = this.appCount();
      const before = this.shown;
      this.stop();
      if (still() || document.hidden || before === target) {
        this.set(target);
        return;
      }
      const startedAt = performance.now();
      const step = (now: number) => {
        const progress = Math.min(1, Math.max(0, (now - startedAt) / 800));
        this.set(Math.round(before + (target - before) * (1 - (1 - progress) ** 3)));
        if (progress < 1) this.frame = requestAnimationFrame(step);
      };
      this.frame = requestAnimationFrame(step);
      // Frames pause in background tabs; the right number must still end up on screen.
      this.timer = window.setTimeout(() => {
        cancelAnimationFrame(this.frame);
        this.set(target);
      }, 1000);
    });
  }
  private set(count: number) {
    this.shown = count;
    this.el.textContent = count.toLocaleString('en-IN');
  }
  private stop() {
    cancelAnimationFrame(this.frame);
    clearTimeout(this.timer);
  }
  ngOnDestroy() {
    this.stop();
  }
}
