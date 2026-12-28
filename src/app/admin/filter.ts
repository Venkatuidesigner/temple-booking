import { Directive, computed, signal } from '@angular/core';
import { Screen } from '../core/base';
import type { Booking, BookingStatus, Slot } from '../core/models';

/** Festival, date, time and status filters shared by the dashboard and the booking list. */
@Directive()
export abstract class Filtered extends Screen {
  readonly statuses: BookingStatus[] = [
    'pending',
    'confirmed',
    'checkedin',
    'cancelled',
    'rejected',
  ];

  // An empty string means "All".
  festivalFilter = signal('');
  dateFilter = signal('');
  timeFilter = signal('');
  statusFilter = signal<BookingStatus | ''>('');

  /** Dates offered in the date list, narrowed by the chosen festival. */
  dates = computed(() => {
    const slots = this.db.slots.filter((slot) => this.matchesFestival(slot));
    return [...new Set(slots.map((slot) => slot.date))].sort();
  });

  /** Start times offered in the time list, narrowed by festival and date. */
  times = computed(() => {
    const slots = this.db.slots.filter(
      (slot) => this.matchesFestival(slot) && this.matchesDate(slot),
    );
    return [...new Set(slots.map((slot) => slot.start))].sort();
  });

  slots = computed(() =>
    this.db.slots.filter(
      (slot) => this.matchesFestival(slot) && this.matchesDate(slot) && this.matchesTime(slot),
    ),
  );

  rows = computed<Booking[]>(() => {
    const slotIds = new Set(this.slots().map((slot) => slot.id));
    const status = this.statusFilter();
    return this.db.bookings.filter(
      (booking) => slotIds.has(booking.slotId) && (!status || booking.status === status),
    );
  });

  // Changing a filter clears the ones below it, so they never point at something hidden.
  setFestival(id: string) {
    this.festivalFilter.set(id);
    this.dateFilter.set('');
    this.timeFilter.set('');
  }

  setDate(date: string) {
    this.dateFilter.set(date);
    this.timeFilter.set('');
  }

  festivalName(id: string) {
    return this.localText(this.db.festivals.find((festival) => festival.id === id)!.name);
  }

  private matchesFestival(slot: Slot) {
    return !this.festivalFilter() || slot.festivalId === this.festivalFilter();
  }

  private matchesDate(slot: Slot) {
    return !this.dateFilter() || slot.date === this.dateFilter();
  }

  private matchesTime(slot: Slot) {
    return !this.timeFilter() || slot.start === this.timeFilter();
  }
}
