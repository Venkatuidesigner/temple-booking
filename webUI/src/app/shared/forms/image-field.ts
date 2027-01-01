import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  inject,
  input,
  signal,
} from '@angular/core';
import { I18n } from '../../core/i18n';
import { IMAGE_TYPES, shrinkImage } from '../../core/images';
import { Icon } from '../icon';
import { Control, formControl, nextId } from './control';

/** Picture upload with a preview. The value is an image address the page can show. */
@Component({
  selector: 'app-image-field',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'field' },
  providers: [formControl(() => ImageField)],
  templateUrl: './image-field.html',
  styleUrls: ['./field.scss', './image-field.scss'],
})
export class ImageField extends Control<string> {
  i18n = inject(I18n);
  label = input.required<string>();
  inputId = input(nextId());
  required = input(false, { transform: booleanAttribute });
  /** For photos of people: cut to a square and shown as a circle. */
  round = input(false, { transform: booleanAttribute });
  hint = input('');
  readonly accept = IMAGE_TYPES.join(',');
  reading = signal(false);
  failed = signal(false);
  over = signal(false);

  picked(box: HTMLInputElement) {
    const file = box.files?.[0];
    box.value = ''; // so the same file can be chosen again
    void this.read(file);
  }
  dropped(event: DragEvent) {
    event.preventDefault();
    this.over.set(false);
    void this.read(event.dataTransfer?.files[0]);
  }
  dragged(event: DragEvent) {
    event.preventDefault();
    this.over.set(true);
  }
  clear() {
    this.failed.set(false);
    this.update('');
  }
  blurred() {
    this.touched();
  }

  private async read(file?: File) {
    if (!file || this.reading() || this.disabled()) return;
    this.reading.set(true);
    this.failed.set(false);
    const image = await shrinkImage(file, this.round());
    this.reading.set(false);
    if (image) this.update(image);
    else this.failed.set(true);
  }
}
