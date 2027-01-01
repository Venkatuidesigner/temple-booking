import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Screen } from '../core/base';
import type { Picture } from '../core/models';
import { Art } from '../shared/art';
import { Checkbox, ImageField, TextField } from '../shared/forms';
import { Icon } from '../shared/icon';
import { LoadingButton } from '../shared/loading-button';
import { ListFilter } from './list-filter';
import { Drawer } from './drawer';

/** The pictures a festival can use. What is added here appears in the festival form. */
@Component({
  selector: 'app-admin-pictures',
  imports: [
    FormsModule,
    Art,
    Icon,
    TextField,
    ImageField,
    Checkbox,
    LoadingButton,
    Drawer,
    ListFilter,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './pictures.html',
})
export class AdminPictures extends Screen {
  private panel = viewChild.required(Drawer);
  private confirm = viewChild.required<ElementRef<HTMLDialogElement>>('confirm');
  draft = signal<Picture | null>(null);
  isNew = signal(false);
  removing = signal<Picture | null>(null);

  list = computed(() =>
    this.db.pictures.map((picture) => ({
      ...picture,
      usedBy: this.db.festivals
        .filter((festival) => festival.art === picture.id)
        .map((festival) => this.localText(festival.name))
        .join(', '),
    })),
  );

  nameFilter = signal('');
  choiceFilter = signal('');
  uses = computed(() => [
    { value: '', label: this.t('all') },
    { value: 'used', label: this.t('inUse') },
    { value: 'free', label: this.t('notUsed') },
    { value: 'gallery', label: this.t('galleryTag') },
  ]);
  shown = computed(() => {
    const name = this.nameFilter().trim().toLowerCase();
    const use = this.choiceFilter();
    return this.list().filter(
      (picture) =>
        (!use || (use === 'gallery' ? picture.gallery : (use === 'used') === !!picture.usedBy)) &&
        (picture.name.en.toLowerCase().includes(name) || picture.name.ta.includes(name)),
    );
  });

  open(id?: string) {
    const picture = this.db.pictures.find((picture) => picture.id === id);
    this.error.set('');
    this.isNew.set(!picture);
    this.draft.set(
      picture
        ? structuredClone(picture)
        : {
            id: 'p' + crypto.randomUUID().slice(0, 8),
            name: { ta: '', en: '' },
            src: '',
            credit: '',
            gallery: false,
          },
    );
    this.panel().open();
  }
  async save() {
    const picture = structuredClone(this.draft()!);
    if (await this.act(() => this.api.savePicture(picture), this.t('saved'))) this.panel().close();
  }

  askRemove(picture: Picture) {
    this.error.set('');
    this.removing.set(picture);
    this.confirm().nativeElement.showModal();
  }
  async remove() {
    const { id } = this.removing()!;
    if (await this.act(() => this.api.deletePicture(id), this.t('pictureRemoved')))
      this.confirm().nativeElement.close();
  }
}
