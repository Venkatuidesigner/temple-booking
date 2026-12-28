import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import type { ICellRendererAngularComp } from 'ag-grid-angular';
import type { ICellRendererParams } from 'ag-grid-community';
import type { User } from '../core/models';
import { Avatar } from '../shared/avatar';

/** Photo and name of a user, in one grid cell. */
@Component({
  selector: 'app-user-cell',
  imports: [Avatar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'person' },
  template: `
    @if (user(); as person) {
      <app-avatar [name]="person.name" [photo]="person.photo" /><b>{{ person.name }}</b>
    }
  `,
  styles: `
    :host {
      display: flex;
      align-items: center;
      gap: 10px;
      height: 100%;
    }
  `,
})
export class UserCell implements ICellRendererAngularComp {
  user = signal<User | undefined>(undefined);

  agInit(params: ICellRendererParams<User>) {
    this.user.set(params.data);
  }
  refresh(params: ICellRendererParams<User>) {
    this.user.set(params.data);
    return true;
  }
}
