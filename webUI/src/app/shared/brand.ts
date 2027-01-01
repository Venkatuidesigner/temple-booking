import { ChangeDetectionStrategy, Component } from '@angular/core';

/** The brand mark: a gopuram in fine lines inside a temple arch. */
@Component({
  selector: 'app-brand',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
  templateUrl: './brand.html',
  styleUrl: './brand.scss',
})
export class Brand {}
