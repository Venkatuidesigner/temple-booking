import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Screen } from '../core/base';
import { Icon } from '../shared/icon';
import { Reveal } from '../shared/motion';
import { PageHead } from '../shared/page-head';
import { PlaceMap } from '../shared/place-map';
import { PHOTOS, PhotoName } from '../shared/photos';

@Component({
  selector: 'app-temple',
  imports: [RouterLink, Icon, Reveal, PageHead, PlaceMap],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './temple.html',
})
export class TemplePage extends Screen {
  readonly photos = PHOTOS;
  readonly names = Object.keys(PHOTOS) as PhotoName[];
}
