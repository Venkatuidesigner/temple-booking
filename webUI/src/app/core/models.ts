export type Lang = 'ta' | 'en';
export interface Bi {
  ta: string;
  en: string;
}
/** The parts of the staff side that a role can open. */
export type Area =
  | 'dashboard'
  | 'festivals'
  | 'pictures'
  | 'slots'
  | 'bookings'
  | 'reports'
  | 'services'
  | 'notices'
  | 'settings'
  | 'users'
  | 'roles'
  | 'gate';
export interface Role {
  id: string;
  name: Bi;
  areas: Area[];
}
export type BookingStatus = 'pending' | 'confirmed' | 'checkedin' | 'cancelled' | 'rejected';

export interface Temple {
  name: Bi;
  place: Bi;
  /** A few lines about the deity. */
  deity: Bi;
  history: Bi;
  address: Bi;
  phone: string;
  mapUrl: string;
  hours: { label: Bi; from: string; to: string }[];
}
export interface Settings {
  /** The fixed clock of the sample data. */
  demoNow?: string;
  maxPeople: number;
  cancelHours: number;
  servicesEnabled: boolean;
  retentionDays: number;
}
export interface User {
  id: string;
  name: string;
  /** What they type to sign in. The password is never part of this record. */
  username: string;
  /** Id of a built-in or custom role. */
  role: string;
  active: boolean;
  /** Photo address, or a data URL while data is kept in the browser. */
  photo?: string;
}
export interface FestivalDate {
  date: string;
  open: boolean;
  closesAt: string;
}
export interface Festival {
  id: string;
  /** The id of a Picture. */
  art: string;
  status: 'draft' | 'published';
  needsApproval: boolean;
  name: Bi;
  desc: Bi;
  activities: Bi[];
  instructions: Bi;
  dates: FestivalDate[];
}
export interface Picture {
  id: string;
  name: Bi;
  /** A file address, or a data URL while pictures are kept in the browser. */
  src: string;
  credit: string;
  /** Shown on the public Photos page. */
  gallery?: boolean;
}
export interface Slot {
  id: string;
  festivalId: string;
  date: string;
  start: string;
  end: string;
  capacity: number;
  walkInQuota: number;
  walkIns: number;
  open: boolean;
  /** People booked, counted by the server. Without it, the bookings at hand are counted. */
  booked?: number;
}
export interface Booking {
  ref: string;
  key: string;
  festivalId: string;
  date: string;
  slotId: string;
  name: string;
  mobile: string;
  email?: string;
  note?: string;
  people: number;
  assist: boolean;
  status: BookingStatus;
  createdAt: string;
  checkedInAt?: string;
  actual?: number;
  reason?: string;
}
export interface TempleService {
  id: string;
  enabled: boolean;
  name: Bi;
  desc: Bi;
  contribution: number;
  capacity: number;
  dates: string[];
  /** Places left by date, counted by the server. */
  left?: Record<string, number>;
}
export interface ServiceBooking {
  ref: string;
  key: string;
  serviceId: string;
  date: string;
  name: string;
  mobile: string;
  createdAt: string;
  status: 'confirmed' | 'cancelled';
}
export interface Announcement {
  id: string;
  date: string;
  active: boolean;
  urgent: boolean;
  text: Bi;
}
export interface AuditEntry {
  at: string;
  who: string;
  action: string;
  target: string;
  before: string;
  after: string;
}

/** A time slot as the gate sees it. */
export interface GateSlot extends Slot {
  festivalName: Bi;
  booked: number;
  /** People checked in so far. */
  arrived: number;
}
/** Only what the gate needs: no email, note or full mobile number. */
export interface GateBooking {
  ref: string;
  name: string;
  /** The last 4 digits. */
  mobileEnd: string;
  festivalId: string;
  festivalName: Bi;
  date: string;
  slotId: string;
  start: string;
  end: string;
  people: number;
  assist: boolean;
  status: BookingStatus;
  checkedInAt?: string;
  actual?: number;
}
export interface GateDay {
  date: string;
  slots: GateSlot[];
  /** The latest check-ins, newest first. */
  arrivals: GateBooking[];
}

/** What the screens read. A visitor has only the public parts and their own bookings. */
export interface Db {
  temple: Temple;
  /** Set once an administrator saves the temple details, so the sample file no longer replaces them. */
  templeEdited?: boolean;
  settings: Settings;
  users: User[];
  /** Custom roles only; the built-in ones are part of the rules. */
  roles: Role[];
  festivals: Festival[];
  pictures: Picture[];
  slots: Slot[];
  bookings: Booking[];
  services: TempleService[];
  serviceBookings: ServiceBooking[];
  announcements: Announcement[];
  audit: AuditEntry[];
}
export interface BookingInput {
  key: string;
  slotId: string;
  name: string;
  mobile: string;
  people: number;
  assist: boolean;
  email?: string;
  note?: string;
}
export interface ServiceBookingInput {
  key: string;
  serviceId: string;
  date: string;
  name: string;
  mobile: string;
}
export type SlotState = 'open' | 'full' | 'closed' | 'past' | 'notopen';
