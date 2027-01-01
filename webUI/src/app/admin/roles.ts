import { ChangeDetectionStrategy, Component, computed, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { ColDef } from 'ag-grid-community';
import { Screen } from '../core/base';
import type { Area, Role } from '../core/models';
import type { Key } from '../core/strings';
import { Checkbox, TextField } from '../shared/forms';
import { Icon } from '../shared/icon';
import { LoadingButton } from '../shared/loading-button';
import { DataGrid, actionButtons } from './data-grid';
import { Drawer } from './drawer';
import { ListFilter } from './list-filter';

type RoleRow = Role & { people: number };

/** The roles a user can have, and the pages each role opens. */
@Component({
  selector: 'app-admin-roles',
  imports: [FormsModule, DataGrid, Icon, TextField, Checkbox, LoadingButton, Drawer, ListFilter],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './roles.html',
})
export class AdminRoles extends Screen {
  private panel = viewChild.required(Drawer);
  draft = signal<Role | null>(null);
  isNew = signal(false);
  readonly areas = this.rules.CHOOSABLE_AREAS;
  readonly rowKey = (role: RoleRow) => role.id;

  rows = computed<RoleRow[]>(() =>
    this.rules.allRoles(this.db).map((role) => ({
      ...role,
      people: this.db.users.filter((user) => user.role === role.id).length,
    })),
  );
  nameFilter = signal('');
  choiceFilter = signal('');
  areaChoices = computed(() => [
    { value: '', label: this.t('all') },
    ...this.areas.map((area) => ({ value: area as string, label: this.areaName(area) })),
  ]);
  shown = computed(() => {
    const name = this.nameFilter().trim().toLowerCase();
    const area = this.choiceFilter();
    return this.rows().filter(
      (role) =>
        (!area || role.areas.some((choice) => choice === area)) &&
        (role.name.en.toLowerCase().includes(name) || role.name.ta.includes(name)),
    );
  });
  columns = computed<ColDef<RoleRow>[]>(() => {
    this.i18n.lang(); // headings are rebuilt when the language changes
    const isCustom = (role: RoleRow) => !this.rules.isBuiltIn(role.id);
    return [
      {
        colId: 'name',
        headerName: this.t('role'),
        valueGetter: ({ data }) => data && this.localText(data.name),
        minWidth: 180,
      },
      {
        colId: 'areas',
        headerName: this.t('canOpen'),
        valueGetter: ({ data }) => data && this.areaNames(data),
        minWidth: 240,
        flex: 3,
        sortable: false,
        wrapText: true,
        autoHeight: true,
        cellClass: 'wrapped',
      },
      { headerName: this.t('users'), field: 'people', minWidth: 100, flex: 0, width: 110 },
      {
        colId: 'actions',
        headerName: '',
        sortable: false,
        flex: 0,
        width: 180,
        pinned: window.innerWidth > 900 ? 'right' : null,
        cellRenderer: actionButtons<RoleRow>([
          { label: this.t('edit'), run: (role) => this.open(role.id), when: isCustom },
          { label: this.t('remove'), run: (role) => this.remove(role), when: isCustom },
        ]),
      },
    ];
  });

  areaName(area: Area) {
    return this.t(area === 'settings' ? 'generalSettings' : (area as Key));
  }
  private areaNames(role: Role) {
    if (role.id === 'super') return this.t('everything');
    return role.areas.map((area) => this.areaName(area)).join(', ');
  }

  open(id?: string) {
    const role = this.db.roles.find((role) => role.id === id);
    this.error.set('');
    this.isNew.set(!role);
    this.draft.set(
      role
        ? structuredClone(role)
        : { id: 'r' + crypto.randomUUID().slice(0, 8), name: { ta: '', en: '' }, areas: [] },
    );
    this.panel().open();
  }
  allow(area: Area, on: boolean) {
    this.draft.update((role) => {
      const chosen = this.areas.filter((choice) =>
        choice === area ? on : role!.areas.includes(choice),
      );
      return { ...role!, areas: chosen };
    });
  }
  async save() {
    const role = structuredClone(this.draft()!);
    if (await this.act(() => this.api.saveRole(role), this.t('saved'))) this.panel().close();
  }
  async remove(role: Role) {
    const sure = await this.alerts.confirm(
      this.t('askRemoveRole', this.localText(role.name)),
      this.t('remove'),
    );
    if (sure) await this.act(() => this.api.deleteRole(role.id), this.t('roleRemoved'));
  }
  closed() {
    this.draft.set(null);
    this.error.set('');
  }
}
