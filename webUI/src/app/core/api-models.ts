import type {
  Announcement,
  Area,
  Festival,
  Picture,
  Role,
  Settings,
  Slot,
  Temple,
  TempleService,
  User,
} from './models';

/** Answers of the server that no screen reads directly. The rest is in models.ts. */
export interface PublicSite {
  /** India time on the server. */
  now: string;
  temple: Temple;
  settings: Settings;
  festivals: Festival[];
  slots: Slot[];
  pictures: Picture[];
  services: TempleService[];
  announcements: Announcement[];
}
export interface SignedInUser {
  user: User;
  role: Role;
}
export interface SignInResult extends SignedInUser {
  token: string;
  expiresAt: string;
}
export interface StopResult {
  festival: Festival;
  announcement: Announcement;
}

/** The parts of the public data that can be read one by one, from public/festivals and so on. */
export type PublicPart = Exclude<keyof PublicSite, 'now'>;

/** The lists for staff: where each one is read, and the areas whose pages need it. */
export const STAFF_LISTS = {
  festivals: {
    address: 'admin/festivals',
    areas: ['dashboard', 'festivals', 'slots', 'bookings', 'reports', 'pictures'],
  },
  slots: {
    address: 'admin/slots',
    areas: ['dashboard', 'festivals', 'slots', 'bookings', 'reports'],
  },
  bookings: { address: 'admin/bookings', areas: ['dashboard', 'bookings', 'reports'] },
  pictures: { address: 'admin/pictures', areas: ['pictures', 'festivals'] },
  announcements: { address: 'admin/announcements', areas: ['notices'] },
  services: { address: 'admin/services', areas: ['services'] },
  serviceBookings: { address: 'admin/service-bookings', areas: ['services'] },
  users: { address: 'admin/users', areas: ['users', 'roles'] },
  roles: { address: 'admin/roles', areas: ['users', 'roles'] },
} as const satisfies Record<string, { address: string; areas: readonly Area[] }>;
export type StaffList = keyof typeof STAFF_LISTS;

/** What the pages of an area show besides the staff lists. */
export const PUBLIC_PARTS_OF_AREA: Partial<Record<Area, readonly PublicPart[]>> = {
  services: ['settings'],
  settings: ['settings', 'temple'],
};
