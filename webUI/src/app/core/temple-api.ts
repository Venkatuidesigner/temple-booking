import { Signal } from '@angular/core';
import type { PublicPart } from './api-models';
import type {
  Announcement,
  Area,
  Bi,
  Booking,
  BookingInput,
  Db,
  Festival,
  GateBooking,
  GateDay,
  Picture,
  Role,
  ServiceBooking,
  ServiceBookingInput,
  Settings,
  Slot,
  Temple,
  TempleService,
  User,
} from './models';

/**
 * The only door between screens and data. HttpTempleApi asks the server in webapi.
 * DummyTempleApi keeps sample data in the browser, for the demo website.
 * Every method that fails throws a RuleError, so Screen.act() can show the reason.
 */
export abstract class TempleApi {
  abstract readonly db: Signal<Db | null>;
  abstract readonly failed: Signal<boolean>;
  /** True for sample data. The screens then say so, and show numbers to try. */
  abstract readonly isSample: boolean;
  abstract now(): string;
  abstract load(): Promise<void>;
  /** Reads the parts a public page shows again. */
  abstract refreshPublic(parts: readonly PublicPart[]): Promise<void>;
  /** Reads what the pages of an area show again. */
  abstract refresh(area: Area): Promise<void>;
  /** Reads the places left of one festival again. Never fails: older counts stay instead. */
  abstract refreshPlaces(festivalId: string): Promise<void>;

  abstract book(input: BookingInput): Promise<Booking>;
  abstract find(ref: string, mobile: string): Promise<Booking>;
  abstract cancelMine(ref: string, mobile: string): Promise<void>;
  abstract changeMine(ref: string, mobile: string, slotId: string): Promise<void>;
  /** Sends a one-time code. Only the sample data returns the code; a real server sends it by SMS. */
  abstract sendCode(mobile: string): Promise<string | undefined>;
  abstract findByMobile(mobile: string, code: string): Promise<Booking[]>;
  abstract bookService(input: ServiceBookingInput): Promise<ServiceBooking>;

  abstract cancel(ref: string, reason: string): Promise<void>;
  abstract decide(ref: string, approve: boolean): Promise<void>;
  abstract checkInAgain(ref: string, actual: number): Promise<void>;

  abstract gateDay(): Promise<GateDay>;
  /** An empty list when nothing matches. */
  abstract searchGate(text: string): Promise<GateBooking[]>;
  abstract checkIn(ref: string, actual: number): Promise<void>;
  abstract walkIns(slotId: string, count: number): Promise<void>;

  abstract saveSlot(slot: Slot): Promise<void>;
  abstract setSlotOpen(slotId: string, open: boolean): Promise<void>;
  abstract saveFestival(festival: Festival): Promise<void>;
  abstract setDayOpen(festivalId: string, date: string, open: boolean): Promise<void>;
  abstract savePicture(picture: Picture): Promise<void>;
  abstract deletePicture(id: string): Promise<void>;
  abstract emergencyStop(festivalId: string, date: string, text: Bi): Promise<void>;
  abstract saveAnnouncement(notice: Announcement): Promise<void>;
  abstract saveService(service: TempleService): Promise<void>;
  abstract saveTemple(temple: Temple): Promise<void>;
  abstract saveSettings(settings: Settings): Promise<void>;
  abstract signIn(username: string, password: string): Promise<User>;
  /** For the person signed in. */
  abstract changePassword(current: string, next: string): Promise<void>;
  /** Leave the password out to keep the present one. */
  abstract saveUser(user: User, password?: string): Promise<void>;
  abstract saveRole(role: Role): Promise<void>;
  abstract deleteRole(id: string): Promise<void>;
  /** Drops everything only staff may see, after signing out. */
  abstract forgetStaff(): void;
  /** Only sample data can be put back to how it was. */
  reset?(): Promise<void>;
}
