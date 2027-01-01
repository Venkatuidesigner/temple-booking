import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { ColDef } from 'ag-grid-community';
import { Screen } from '../core/base';
import { Checkbox, TextField } from '../shared/forms';
import { LoadingButton } from '../shared/loading-button';
import type { ServiceBooking } from '../core/models';
import { Icon } from '../shared/icon';
import { Reveal } from '../shared/motion';
import { DataGrid, dateColumn } from './data-grid';
@Component({
  selector: 'app-admin-services',
  imports: [FormsModule, Icon, Reveal, DataGrid, TextField, Checkbox, LoadingButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './services.html',
})
export class AdminServices extends Screen {
  private saved = computed(() => this.db.services);
  /** What is typed here stays until the services themselves change. */
  list = computed(() => structuredClone(this.saved()));
  readonly rowKey = (booking: ServiceBooking) => booking.ref;
  bookings = computed(() => [...this.db.serviceBookings]);
  columns = computed<ColDef<ServiceBooking>[]>(() => {
    this.i18n.lang(); // headings are rebuilt when the language changes
    return [
      { headerName: this.t('ref'), field: 'ref' },
      {
        headerName: this.t('services'),
        valueGetter: ({ data }) => data && this.nameOf(data.serviceId),
      },
      dateColumn(
        this.t('date'),
        (booking) => booking.date,
        (date) => this.i18n.shortDate(date),
      ),
      { headerName: this.t('name'), field: 'name' },
      { headerName: this.t('mobile'), field: 'mobile' },
    ];
  });
  nameOf(id: string) {
    return this.localText(this.db.services.find((service) => service.id === id)!.name);
  }
  save(service: ReturnType<typeof this.list>[number]) {
    return this.act(() => this.api.saveService({ ...service }), this.t('saved'));
  }
}
