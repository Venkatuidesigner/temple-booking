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
  demoNow: string;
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

/** Everything the dummy JSON holds. The real API keeps this in SQL Server. */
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
export type SlotState = 'open' | 'full' | 'closed' | 'past' | 'notopen';
