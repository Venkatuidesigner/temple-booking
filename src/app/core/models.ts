export type Lang = 'ta' | 'en';
export interface Bi { ta: string; en: string }
export type Role = 'super' | 'admin' | 'staff';
export type BookingStatus = 'pending' | 'confirmed' | 'checkedin' | 'cancelled' | 'rejected';

export interface Temple {
  name: Bi; place: Bi; history: Bi; address: Bi; phone: string; mapUrl: string;
  hours: { label: Bi; from: string; to: string }[];
}
export interface Settings { demoNow: string; maxPeople: number; cancelHours: number; servicesEnabled: boolean; retentionDays: number }
export interface User { id: string; name: string; role: Role; active: boolean }
export interface FestivalDate { date: string; open: boolean; closesAt: string }
export interface Festival {
  id: string; art: 'gopuram' | 'lamp' | 'kolam'; status: 'draft' | 'published'; needsApproval: boolean;
  name: Bi; desc: Bi; activities: Bi[]; instructions: Bi; dates: FestivalDate[];
}
export interface Slot {
  id: string; festivalId: string; date: string; start: string; end: string;
  capacity: number; walkInQuota: number; walkIns: number; open: boolean;
}
export interface Booking {
  ref: string; key: string; festivalId: string; date: string; slotId: string;
  name: string; mobile: string; email?: string; note?: string; people: number; assist: boolean;
  status: BookingStatus; createdAt: string; checkedInAt?: string; actual?: number; reason?: string;
}
export interface TempleService { id: string; enabled: boolean; name: Bi; desc: Bi; contribution: number; capacity: number; dates: string[] }
export interface ServiceBooking { ref: string; key: string; serviceId: string; date: string; name: string; mobile: string; createdAt: string; status: 'confirmed' | 'cancelled' }
export interface Announcement { id: string; date: string; active: boolean; urgent: boolean; text: Bi }
export interface AuditEntry { at: string; who: string; action: string; target: string; before: string; after: string }

/** Everything the dummy JSON holds. The real API keeps this in SQL Server. */
export interface Db {
  temple: Temple; settings: Settings; users: User[]; festivals: Festival[]; slots: Slot[]; bookings: Booking[];
  services: TempleService[]; serviceBookings: ServiceBooking[]; announcements: Announcement[]; audit: AuditEntry[];
}
export interface BookingInput {
  key: string; slotId: string; name: string; mobile: string; people: number; assist: boolean; email?: string; note?: string;
}
export type SlotState = 'open' | 'full' | 'closed' | 'past' | 'notopen';
