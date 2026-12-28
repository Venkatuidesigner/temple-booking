import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** A person's photo, or the first letter of their name when there is none. */
@Component({
  selector: 'app-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'avatar', 'aria-hidden': 'true' },
  template: `@if (photo()) {
      <img [src]="photo()" alt="" />
    } @else {
      {{ name().charAt(0) }}
    }`,
  styles: `
    :host {
      overflow: hidden;
    }
    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  `,
})
export class Avatar {
  name = input.required<string>();
  photo = input<string | undefined>('');
}
