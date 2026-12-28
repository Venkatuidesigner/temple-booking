import { Signal } from '@angular/core';
import type {
  Announcement,
  Bi,
  Booking,
  BookingInput,
  Db,
  Festival,
  Picture,
  Role,
  ServiceBooking,
  Settings,
  Slot,
  TempleService,
  User,
} from './models';

/**
 * The only door between screens and data. DummyTempleApi reads JSON files today.
 * To go live, write HttpTempleApi with the same methods and swap the provider in app.config.ts.
 */
export abstract class TempleApi {
  abstract readonly db: Signal<Db | null>;
  abstract readonly failed: Signal<boolean>;
  abstract now(): string;
  abstract load(): Promise<void>;

  abstract book(input: BookingInput): Promise<Booking>;
  abstract find(ref: string, mobile: string): Promise<Booking>;
  abstract cancelMine(ref: string, mobile: string): Promise<void>;
  abstract bookService(input: {
    key: string;
    serviceId: string;
    date: string;
    name: string;
    mobile: string;
  }): Promise<ServiceBooking>;

  abstract cancel(ref: string, reason: string): Promise<void>;
  abstract decide(ref: string, approve: boolean): Promise<void>;
  abstract checkIn(ref: string, actual: number, allowRepeat?: boolean): Promise<void>;
  abstract walkIns(slotId: string, count: number): Promise<void>;
  abstract saveSlot(slot: Slot): Promise<void>;
  abstract setSlotOpen(slotId: string, open: boolean): Promise<void>;
  abstract saveFestival(f: Festival): Promise<void>;
  abstract savePicture(picture: Picture): Promise<void>;
  abstract deletePicture(id: string): Promise<void>;
  abstract emergencyStop(festivalId: string, date: string, text: Bi): Promise<void>;
  abstract saveAnnouncement(a: Announcement): Promise<void>;
  abstract saveService(s: TempleService): Promise<void>;
  abstract saveSettings(s: Settings): Promise<void>;
  abstract saveUser(u: User): Promise<void>;
  abstract saveRole(role: Role): Promise<void>;
  abstract deleteRole(id: string): Promise<void>;
  abstract reset(): Promise<void>;
}
