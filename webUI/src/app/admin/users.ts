import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { ColDef } from 'ag-grid-community';
import { Access } from '../core/access';
import { Auth } from '../core/auth';
import { Screen } from '../core/base';
import type { User } from '../core/models';
import { ImageField, SelectField, TextField } from '../shared/forms';
import { Icon } from '../shared/icon';
import { LoadingButton } from '../shared/loading-button';
import { DataGrid, actionButtons } from './data-grid';
import { Drawer } from './drawer';
import { ListFilter } from './list-filter';
import { UserCell } from './user-cell';

/** Who can sign in, and what each person may do. */
@Component({
  selector: 'app-admin-users',
  imports: [
    FormsModule,
    ListFilter,
    DataGrid,
    Icon,
    ImageField,
    TextField,
    SelectField,
    LoadingButton,
    Drawer,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './users.html',
})
export class AdminUsers extends Screen {
  auth = inject(Auth);
  access = inject(Access);
  private panel = viewChild.required(Drawer);
  draft = signal<User | null>(null);
  isNew = signal(false);
  password = signal('');
  /** Roles this person may give to others, the one with the least access first. */
  roles = computed(() =>
    this.rules
      .allRoles(this.db)
      .filter((role) => role.id !== 'super' && this.rules.canManage(this.access.role(), role))
      .sort((a, b) => a.areas.length - b.areas.length)
      .map((role) => ({ value: role.id, label: this.localText(role.name) })),
  );

  nameFilter = signal('');
  roleFilter = signal('');
  /** Off: only people who can sign in now. */
  showAll = signal(false);
  roleChoices = computed(() => [
    { value: '', label: this.t('all') },
    ...this.rules
      .allRoles(this.db)
      .map((role) => ({ value: role.id, label: this.localText(role.name) })),
  ]);
  rows = computed(() => {
    const name = this.nameFilter().trim().toLowerCase();
    const role = this.roleFilter();
    return this.db.users.filter(
      (user) =>
        (this.showAll() || user.active) &&
        (!role || user.role === role) &&
        user.name.toLowerCase().includes(name),
    );
  });

  readonly rowKey = (user: User) => user.id;
  columns = computed<ColDef<User>[]>(() => {
    this.i18n.lang(); // headings are rebuilt when the language changes
    // The photo and the buttons are not part of the cell's value, so always redraw them.
    const redraw = { equals: () => false };
    return [
      {
        headerName: this.t('name'),
        field: 'name',
        minWidth: 180,
        flex: 2,
        cellRenderer: UserCell,
        ...redraw,
      },
      { headerName: this.t('username'), field: 'username', minWidth: 130 },
      {
        colId: 'role',
        headerName: this.t('role'),
        valueGetter: ({ data }) => data && this.roleName(data),
        minWidth: 170,
      },
      {
        colId: 'status',
        headerName: this.t('status'),
        valueGetter: ({ data }) => data && this.t(data.active ? 'active' : 'inactive'),
        minWidth: 140,
      },
      {
        colId: 'actions',
        headerName: '',
        sortable: false,
        flex: 0,
        width: 220,
        pinned: window.innerWidth > 900 ? 'right' : null,
        cellRenderer: actionButtons<User>([
          {
            label: this.t('edit'),
            run: (user) => this.open(user),
            when: (user) => this.may(user) || this.isMe(user),
          },
          {
            label: (user) => this.t(user.active ? 'turnOff' : 'turnOn'),
            run: (user) => this.flip(user),
            when: (user) => this.may(user),
          },
        ]),
        ...redraw,
      },
    ];
  });

  /** Nobody can switch off their own account or change their own role. */
  may(user: User) {
    return (
      !this.isMe(user) && this.rules.canManage(this.access.role(), this.rules.roleOf(this.db, user))
    );
  }
  async flip(user: User) {
    if (user.active) {
      const question = this.t('askUserOff', user.name);
      const sure = await this.alerts.confirm(question, this.t('turnOff'), this.t('askUserOffNote'));
      if (!sure) return;
    }
    await this.act(() => this.api.saveUser({ ...user, active: !user.active }), this.t('saved'));
  }
  roleName(user: User) {
    const role = this.rules.roleOf(this.db, user);
    return role ? this.localText(role.name) : '';
  }
  isMe(user: User) {
    return user.id === this.auth.user()?.id;
  }
  open(user?: User) {
    this.password.set('');
    this.error.set('');
    this.isNew.set(!user);
    this.draft.set(
      user
        ? { ...user }
        : {
            id: 'u' + crypto.randomUUID().slice(0, 8),
            name: '',
            username: '',
            role: this.roles()[0].value,
            active: true,
          },
    );
    this.panel().open();
  }
  async save() {
    const draft = this.draft()!;
    const user: User = {
      ...draft,
      name: draft.name.trim(),
      username: draft.username.trim().toLowerCase(),
      photo: draft.photo || undefined,
    };
    if (!(await this.act(() => this.api.saveUser(user, this.password()), this.t('saved')))) return;
    const saved = this.db.users.find((other) => other.id === user.id);
    if (saved && this.isMe(saved)) this.auth.set(saved);
    this.panel().close();
  }
  closed() {
    this.draft.set(null);
    this.error.set('');
  }
}
