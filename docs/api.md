# API list and interfaces

The server of the temple booking app. It is built in [webapi](../webapi/README.md), where Swagger shows the same list and lets you try each API. The app uses it through `HttpTempleApi`; only the demo website runs on sample JSON. The list comes from the methods in `webUI/src/app/core/temple-api.ts`, the rules in `webUI/src/app/core/rules.ts` and the data each screen reads.

- Server: ASP.NET Core, with SQL Server. Tables are in [database.md](database.md).
- Base address: `/api`, on the same server as the website. All bodies are JSON, except the picture upload.

## Contents

1. [Common rules](#1-common-rules)
2. [API list](#2-api-list)
3. [Interfaces](#3-interfaces)
4. [What the server must check](#4-what-the-server-must-check)
5. [Error codes](#5-error-codes)
6. [Which app method calls which API](#6-which-app-method-calls-which-api)
7. [How the app uses it](#7-how-the-app-uses-it)
8. [Questions to settle first](#8-questions-to-settle-first)

## 1. Common rules

| Topic         | Rule                                                                                                                  |
| ------------- | --------------------------------------------------------------------------------------------------------------------- |
| Dates         | `2026-12-20`                                                                                                          |
| Times         | `06:00`, 24 hours                                                                                                     |
| Date-times    | `2026-12-20T06:00`, India time, without a zone. The server clock decides, never the phone.                            |
| Two languages | Text shown to people is `{ "ta": "...", "en": "..." }`                                                                |
| Sign-in       | Staff calls send `Authorization: Bearer <token>`. Devotees never sign in.                                             |
| Permission    | Each staff call needs an area of the person's role, such as `bookings`. Without it the answer is 403.                 |
| Ids           | The server makes the id of anything new. `POST` adds and `PUT` replaces.                                              |
| Success       | `200` with the saved record, `201` for something new, `204` when there is nothing to return                           |
| Problem       | A 4xx status with `{ "code": "slot_full", "detail": "2" }`. The app shows its own Tamil or English text for the code. |
| Change log    | Every change writes one line to `audit_log`: who, when, what, before and after                                        |

Mobile numbers and booking numbers travel in the body, not in the address, so they do not end up in server logs. That is why the lookups below use `POST`.

## 2. API list

### Public website, no sign-in

| #   | Method | Address                        | Purpose                                      | Request               | Answer                |
| --- | ------ | ------------------------------ | -------------------------------------------- | --------------------- | --------------------- |
| 1   | GET    | `/public/site`                 | Everything public, for the first page opened |                       | `PublicSite`          |
| 2   | GET    | `/public/festivals/{id}/slots` | Fresh places left, before choosing a time    |                       | `SlotWithCount[]`     |
| 50  | GET    | `/public/festivals`            | Festivals on the website                     |                       | `Festival[]`          |
| 51  | GET    | `/public/slots`                | Their time slots with the places taken       |                       | `SlotWithCount[]`     |
| 52  | GET    | `/public/pictures`             | Pictures of the gallery and the festivals    |                       | `Picture[]`           |
| 53  | GET    | `/public/services`             | Poojas and services on offer                 |                       | `ServiceWithPlaces[]` |
| 54  | GET    | `/public/announcements`        | Announcements shown now                      |                       | `Announcement[]`      |
| 55  | GET    | `/public/temple`               | Name, address, hours and history             |                       | `Temple`              |
| 56  | GET    | `/public/settings`             | Booking rules a visitor should know          |                       | `SiteSettings`        |
| 3   | POST   | `/bookings`                    | Book a visit                                 | `BookingInput`        | `Booking`             |
| 4   | POST   | `/bookings/find`               | Find one booking                             | `BookingLookup`       | `Booking`             |
| 5   | POST   | `/bookings/change-time`        | Move to another time                         | `ChangeTimeInput`     | `Booking`             |
| 6   | POST   | `/bookings/cancel`             | Cancel my booking                            | `BookingLookup`       | `Booking`             |
| 7   | POST   | `/bookings/send-code`          | Send a one-time code by SMS                  | `SendCodeInput`       | 204                   |
| 8   | POST   | `/bookings/find-by-code`       | List the bookings of a mobile number         | `CodeLookup`          | `Booking[]`           |
| 9   | POST   | `/service-bookings`            | Book a pooja or service                      | `ServiceBookingInput` | `ServiceBooking`      |

### Staff account

| #   | Method | Address                 | Purpose                              | Who       | Request               | Answer         |
| --- | ------ | ----------------------- | ------------------------------------ | --------- | --------------------- | -------------- |
| 10  | POST   | `/auth/sign-in`         | Sign in                              | Anyone    | `SignInInput`         | `SignInResult` |
| 11  | GET    | `/auth/me`              | Who is signed in, and their role now | Any staff |                       | `SignedInUser` |
| 12  | POST   | `/auth/change-password` | Change my password                   | Any staff | `ChangePasswordInput` | 204            |

Signing out needs no call: the app forgets the token.

### Festivals and slots

| #   | Method | Address                                             | Purpose                                    | Area                                                                 | Request         | Answer            |
| --- | ------ | --------------------------------------------------- | ------------------------------------------ | -------------------------------------------------------------------- | --------------- | ----------------- |
| 13  | GET    | `/admin/festivals`                                  | All festivals, drafts too                  | `dashboard`, `festivals`, `slots`, `bookings`, `reports`, `pictures` |                 | `Festival[]`      |
| 14  | POST   | `/admin/festivals`                                  | Add a festival                             | `festivals`                                                          | `FestivalInput` | `Festival`        |
| 15  | PUT    | `/admin/festivals/{id}`                             | Change a festival                          | `festivals`                                                          | `FestivalInput` | `Festival`        |
| 16  | PATCH  | `/admin/festivals/{id}/dates/{date}`                | Open or close booking for one day          | `slots`                                                              | `OpenInput`     | `Festival`        |
| 17  | POST   | `/admin/festivals/{id}/dates/{date}/emergency-stop` | Close the day and publish an urgent notice | `slots`                                                              | `StopInput`     | `StopResult`      |
| 18  | GET    | `/admin/slots`                                      | All slots with their booked count          | `dashboard`, `festivals`, `slots`, `bookings`, `reports`             |                 | `SlotWithCount[]` |
| 19  | POST   | `/admin/slots`                                      | Add a slot                                 | `slots`                                                              | `NewSlotInput`  | `SlotWithCount`   |
| 20  | PUT    | `/admin/slots/{id}`                                 | Change time, capacity or walk-in quota     | `slots`                                                              | `SlotInput`     | `SlotWithCount`   |
| 21  | PATCH  | `/admin/slots/{id}/open`                            | Close or reopen a slot                     | `slots`                                                              | `OpenInput`     | `SlotWithCount`   |

### Bookings

| #   | Method | Address                                       | Purpose                                                        | Area                               | Request         | Answer      |
| --- | ------ | --------------------------------------------- | -------------------------------------------------------------- | ---------------------------------- | --------------- | ----------- |
| 22  | GET    | `/admin/bookings`                             | Booking list. Optional filters: `festivalId`, `date`, `status` | `bookings`, `dashboard`, `reports` |                 | `Booking[]` |
| 23  | POST   | `/admin/bookings/{bookingRef}/decision`       | Approve or reject a waiting booking                            | `bookings`                         | `DecisionInput` | `Booking`   |
| 24  | POST   | `/admin/bookings/{bookingRef}/cancel`         | Cancel with a reason                                           | `bookings`                         | `CancelInput`   | `Booking`   |
| 25  | POST   | `/admin/bookings/{bookingRef}/check-in-again` | Allow a second entry                                           | `bookings`                         | `CheckInInput`  | `Booking`   |

The dashboard figures, reports and CSV files are worked out in the browser from calls 13, 18 and 22, so they need no API of their own.

### Gate

| #   | Method | Address                                | Purpose                                          | Area   | Request           | Answer          |
| --- | ------ | -------------------------------------- | ------------------------------------------------ | ------ | ----------------- | --------------- |
| 26  | GET    | `/gate/today`                          | Today's slots, counts and the last 8 arrivals    | `gate` |                   | `GateDay`       |
| 27  | POST   | `/gate/search`                         | Find by booking number, QR code or mobile number | `gate` | `GateSearchInput` | `GateBooking[]` |
| 28  | POST   | `/gate/bookings/{bookingRef}/check-in` | Check in, with the number of people who came     | `gate` | `CheckInInput`    | `GateBooking`   |
| 29  | POST   | `/gate/slots/{id}/walk-ins`            | Add or take away walk-ins                        | `gate` | `WalkInInput`     | `SlotWithCount` |

### Pictures, announcements and services

| #   | Method | Address                     | Purpose                               | Area                    | Request             | Answer             |
| --- | ------ | --------------------------- | ------------------------------------- | ----------------------- | ------------------- | ------------------ |
| 30  | POST   | `/admin/uploads`            | Store one image file, get its address | `pictures`, `users`     | form field `file`   | `UploadResult`     |
| 31  | GET    | `/admin/pictures`           | All pictures                          | `pictures`, `festivals` |                     | `Picture[]`        |
| 32  | POST   | `/admin/pictures`           | Add a picture                         | `pictures`              | `PictureInput`      | `Picture`          |
| 33  | PUT    | `/admin/pictures/{id}`      | Change a picture                      | `pictures`              | `PictureInput`      | `Picture`          |
| 34  | DELETE | `/admin/pictures/{id}`      | Remove a picture                      | `pictures`              |                     | 204                |
| 35  | GET    | `/admin/announcements`      | All announcements, hidden ones too    | `notices`               |                     | `Announcement[]`   |
| 36  | POST   | `/admin/announcements`      | Add an announcement                   | `notices`               | `AnnouncementInput` | `Announcement`     |
| 37  | PUT    | `/admin/announcements/{id}` | Show or hide, or change the text      | `notices`               | `AnnouncementInput` | `Announcement`     |
| 38  | GET    | `/admin/services`           | All poojas and services               | `services`              |                     | `TempleService[]`  |
| 39  | PUT    | `/admin/services/{id}`      | Change a service                      | `services`              | `ServiceInput`      | `TempleService`    |
| 40  | GET    | `/admin/service-bookings`   | Service booking list                  | `services`              |                     | `ServiceBooking[]` |

### Settings, users and roles

| #   | Method | Address             | Purpose                         | Area             | Request        | Answer         |
| --- | ------ | ------------------- | ------------------------------- | ---------------- | -------------- | -------------- |
| 41  | PUT    | `/admin/settings`   | Change the booking rules        | `settings`       | `SiteSettings` | `SiteSettings` |
| 42  | PUT    | `/admin/temple`     | Change the temple details       | `settings`       | `Temple`       | `Temple`       |
| 43  | GET    | `/admin/users`      | All staff users                 | `users`, `roles` |                | `User[]`       |
| 44  | POST   | `/admin/users`      | Add a user                      | `users`          | `UserInput`    | `User`         |
| 45  | PUT    | `/admin/users/{id}` | Change a user, switch on or off | `users`          | `UserInput`    | `User`         |
| 46  | GET    | `/admin/roles`      | Custom roles                    | `users`, `roles` |                | `Role[]`       |
| 47  | POST   | `/admin/roles`      | Add a custom role               | `roles`          | `RoleInput`    | `Role`         |
| 48  | PUT    | `/admin/roles/{id}` | Change a custom role            | `roles`          | `RoleInput`    | `Role`         |
| 49  | DELETE | `/admin/roles/{id}` | Remove a custom role            | `roles`          |                | 204            |

The settings and temple details are read from `/public/site`, because the public pages show them too.

## 3. Interfaces

Names and fields match `webUI/src/app/core/models.ts`, so the screens can use the answers as they are.

### Shared

```ts
interface Bi {
  ta: string;
  en: string;
}

type Area =
  | "dashboard"
  | "festivals"
  | "pictures"
  | "slots"
  | "bookings"
  | "reports"
  | "services"
  | "notices"
  | "settings"
  | "users"
  | "roles"
  | "gate";

interface ApiError {
  code: string;
  /** A number or a date-time for the message, such as the places left. */
  detail: string;
}
```

### Records

```ts
interface Temple {
  name: Bi;
  place: Bi;
  deity: Bi;
  history: Bi;
  address: Bi;
  phone: string;
  mapUrl: string;
  hours: { label: Bi; from: string; to: string }[];
}

interface SiteSettings {
  maxPeople: number;
  cancelHours: number;
  servicesEnabled: boolean;
  retentionDays: number;
}

interface FestivalDate {
  date: string;
  open: boolean;
  closesAt: string;
}

interface Festival {
  id: string;
  /** The id of a picture. */
  art: string;
  status: "draft" | "published";
  needsApproval: boolean;
  name: Bi;
  desc: Bi;
  activities: Bi[];
  instructions: Bi;
  dates: FestivalDate[];
}

interface Slot {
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

interface SlotWithCount extends Slot {
  /** People in pending, confirmed and checked-in bookings. */
  booked: number;
}

type BookingStatus =
  "pending" | "confirmed" | "checkedin" | "cancelled" | "rejected";

interface Booking {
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
  /** People who really came. */
  actual?: number;
  reason?: string;
}

interface Picture {
  id: string;
  name: Bi;
  src: string;
  credit: string;
  /** Shown on the public Photos page. */
  gallery?: boolean;
}

interface Announcement {
  id: string;
  date: string;
  active: boolean;
  urgent: boolean;
  text: Bi;
}

interface TempleService {
  id: string;
  enabled: boolean;
  name: Bi;
  desc: Bi;
  /** Rupees, paid at the temple. */
  contribution: number;
  /** Bookings for each date. */
  capacity: number;
  dates: string[];
}

interface ServiceBooking {
  ref: string;
  key: string;
  serviceId: string;
  date: string;
  name: string;
  mobile: string;
  createdAt: string;
  status: "confirmed" | "cancelled";
}

interface Role {
  id: string;
  name: Bi;
  areas: Area[];
}

interface User {
  id: string;
  name: string;
  username: string;
  /** The id of a role: super, admin, staff or a custom one. */
  role: string;
  active: boolean;
  photo?: string;
}
```

### Public website

```ts
interface PublicSite {
  /** India time on the server. */
  now: string;
  temple: Temple;
  settings: SiteSettings;
  /** Published festivals only. */
  festivals: Festival[];
  slots: SlotWithCount[];
  /** Pictures of published festivals and of the Photos page. */
  pictures: Picture[];
  /** Empty when services are switched off. */
  services: ServiceWithPlaces[];
  /** Active announcements only. */
  announcements: Announcement[];
}

interface ServiceWithPlaces extends TempleService {
  /** Places left by date, such as { "2026-12-20": 48 }. */
  left: Record<string, number>;
}

interface BookingInput {
  /** One new key for each attempt. The same key returns the first booking, so a retry never books twice. */
  key: string;
  slotId: string;
  name: string;
  mobile: string;
  people: number;
  assist: boolean;
  email?: string;
  note?: string;
}

interface BookingLookup {
  ref: string;
  mobile: string;
}

interface ChangeTimeInput extends BookingLookup {
  slotId: string;
}

interface SendCodeInput {
  mobile: string;
}

interface CodeLookup {
  mobile: string;
  code: string;
}

interface ServiceBookingInput {
  key: string;
  serviceId: string;
  date: string;
  name: string;
  mobile: string;
}
```

### Staff account

```ts
interface SignInInput {
  username: string;
  password: string;
}

interface SignedInUser {
  user: User;
  role: Role;
}

interface SignInResult extends SignedInUser {
  token: string;
  expiresAt: string;
}

interface ChangePasswordInput {
  current: string;
  next: string;
}
```

### Administration

```ts
type FestivalInput = Omit<Festival, "id">;
type PictureInput = Omit<Picture, "id">;
type AnnouncementInput = Omit<Announcement, "id">;
type ServiceInput = Omit<TempleService, "id">;
type RoleInput = Omit<Role, "id">;

/** Walk-ins and open are left out, so saving the form cannot undo a change made at the gate. */
interface SlotInput {
  start: string;
  end: string;
  capacity: number;
  walkInQuota: number;
}

interface NewSlotInput extends SlotInput {
  festivalId: string;
  date: string;
}

interface OpenInput {
  open: boolean;
}

interface StopInput {
  text: Bi;
}

interface StopResult {
  festival: Festival;
  announcement: Announcement;
}

interface DecisionInput {
  approve: boolean;
}

interface CancelInput {
  reason: string;
}

interface UserInput extends Omit<User, "id"> {
  /** Needed for a new user. Left out, the present password stays. */
  password?: string;
}

interface UploadResult {
  url: string;
}
```

### Gate

```ts
interface GateDay {
  date: string;
  slots: GateSlot[];
  arrivals: GateBooking[];
}

interface GateSlot extends SlotWithCount {
  festivalName: Bi;
  /** People checked in so far. */
  arrived: number;
}

/** Only what the gate needs: no email, note or full mobile number. */
interface GateBooking {
  ref: string;
  name: string;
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

interface GateSearchInput {
  /** OAT-AB2C3, AB2C3 or a 10-digit mobile number. */
  text: string;
}

interface CheckInInput {
  actual: number;
}

interface WalkInInput {
  /** Below zero takes walk-ins away. */
  count: number;
}
```

### Example: book a visit

```http
POST /api/bookings
Content-Type: application/json

{
  "key": "4b0d5d0e-6b0e-4a53-9c43-0c5b7f6f2a11",
  "slotId": "margazhi-2026-12-20-06",
  "name": "Sample Devotee",
  "mobile": "9000000001",
  "people": 2,
  "assist": false
}
```

The answer when it worked, `201`:

```json
{
  "ref": "OAT-AB2C3",
  "key": "4b0d5d0e-6b0e-4a53-9c43-0c5b7f6f2a11",
  "festivalId": "margazhi",
  "date": "2026-12-20",
  "slotId": "margazhi-2026-12-20-06",
  "name": "Sample Devotee",
  "mobile": "9000000001",
  "people": 2,
  "assist": false,
  "status": "confirmed",
  "createdAt": "2026-12-18T06:40"
}
```

The answer when only one place is left, `409`:

```json
{ "code": "slot_full", "detail": "1" }
```

## 4. What the server must check

The browser checks too, but only to help the person. `rules.ts` is the full description, and `tests/rules.test.ts` has cases worth repeating on the server.

**Booking (3)**

- The name has at least 2 letters. The mobile number has 10 digits and starts with 6, 7, 8 or 9.
- People: from 1 to `maxPeople`.
- The festival is published, the day is open and before `closesAt`, and the slot is open and has not ended.
- One active booking for each mobile number, festival and date. Active means pending, confirmed or checked in.
- Enough places are left. Count and save in one transaction, with the slot row locked, so two people cannot take the last place.
- The status is `pending` when the festival needs approval, otherwise `confirmed`.
- The booking number is `OAT-` and 5 characters from `23456789ABCDEFGHJKMNPQRSTUVWXYZ`. Services use `SVC-`.

**Change time and cancel by the devotee (5, 6)**

- Only pending or confirmed bookings, and only until `cancelHours` before the slot starts.
- The new time belongs to the same festival, is a different slot and follows the booking checks. The booking number stays. A festival that needs approval sets it back to `pending`.

**One-time code (7, 8)**

- Give the same answer whether or not the number has bookings.
- The code ends after 5 minutes and 5 wrong tries, and one number can ask 3 times an hour. A code works once.
- The sample app shows the code on screen. The real server must never return it.

**Lookup and sign-in (4, 10)**

- Limit tries from one address, because a booking number is short.
- One message for a wrong username and a wrong password.
- Passwords have at least 8 characters and are kept as hashes.
- On every staff call, check that the user is still active, and read the role from the database.

**Cancel, approve and check in by staff (23, 24, 25, 28)**

- Only pending bookings can be approved or rejected. Cancelling needs a reason.
- Check-in: confirmed bookings only, and `actual` from 1 to the number booked.
- The gate can check in only for today.
- A second check-in is refused at the gate. Only call 25 allows it.

**Walk-ins (29)**

- The total stays between 0 and the walk-in quota. Add to the stored number in one step, since two gates may press the button together.

**Festivals and slots (14 to 21)**

- Both names and at least one date are needed, and no date twice.
- A date with active bookings cannot be removed. Close it instead.
- A slot ends after it starts, does not overlap another slot of the same festival and day, and has a capacity of at least what is booked. The quota is at least the walk-ins already counted.
- An emergency stop closes the day and adds the notice together. Existing bookings stay.

**Services (9, 39)**

- Services are switched on, this one is enabled, and the date is offered and not past.
- One booking for each mobile number, service and date, up to the capacity.

**Pictures (30 to 34)**

- JPEG, PNG or WebP. The app already shrinks pictures to 1200 px and staff photos to 256 px.
- Check the file itself, not only its name, and give it a new name.
- A picture used by a festival cannot be removed.

**Users and roles (43 to 49)**

- The app checks who may manage whom only on the screen, so the server has to repeat `canManage`: a super administrator manages everyone, and others only roles that open less than their own.
- Nobody can switch off their own account or change their own role.
- Usernames are unique: 3 to 30 small letters, numbers, dot, dash or underscore.
- The roles `super`, `admin` and `staff` are fixed. A custom role needs at least one area, never `roles`, and a name nobody else uses. It cannot be removed while a user has it.

## 5. Error codes

The app already has Tamil and English texts for these.

| Status | Codes                                                                                                                                                                                                                        |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 400    | `bad_name`, `bad_mobile`, `bad_email`, `bad_people`, `bad_capacity`, `bad_time`, `bad_username`, `bad_password`, `bad_code`, `bad_phone`, `bad_link`, `date_exists`, `required`, `role_areas`, `same_slot`, `password_wrong` |
| 401    | `sign_in`                                                                                                                                                                                                                    |
| 403    | `switched_off`                                                                                                                                                                                                               |
| 404    | `not_found`                                                                                                                                                                                                                  |
| 409    | `slot_full`, `slot_closed`, `duplicate_mobile`, `cancel_late`, `not_active`, `already_in`, `not_approved`, `walkin_full`, `below_booked`, `slot_overlap`, `picture_used`, `username_taken`, `role_used`, `role_name`         |

`detail` is filled for these codes:

| Code                       | Detail                                       |
| -------------------------- | -------------------------------------------- |
| `slot_full`, `walkin_full` | Places left                                  |
| `already_in`               | When the booking was checked in              |
| `below_booked`             | People booked, or the date that has bookings |

These come only from the server:

| Status | Code           | When                                                         |
| ------ | -------------- | ------------------------------------------------------------ |
| 401    | `signed_out`   | The token is missing or has ended                            |
| 403    | `not_allowed`  | The role does not include the area                           |
| 429    | `too_many`     | Too many tries                                               |
| 400    | `too_long`     | A text is longer than its column. Detail: the longest length |
| 400    | `bad_image`    | Not a JPEG, PNG or WebP, or over 3 MB                        |
| 409    | `other_day`    | Check-in for another day. Detail: the date booked            |
| 503    | `sms_off`      | No SMS company is connected                                  |
| 500    | `server_error` | Something unexpected went wrong                              |

`storage_full` and `password_match` stay in the browser only.

## 6. Which app method calls which API

| Method in `TempleApi` | API                                                     |
| --------------------- | ------------------------------------------------------- |
| `load`                | 1. For staff also 11, and the lists their role may read |
| `now`                 | `now` from 1, moved on by the time passed since         |
| `book`                | 3                                                       |
| `find`                | 4                                                       |
| `changeMine`          | 5                                                       |
| `cancelMine`          | 6                                                       |
| `sendCode`            | 7                                                       |
| `findByMobile`        | 8                                                       |
| `bookService`         | 9                                                       |
| `signIn`              | 10, then the staff lists                                |
| `changePassword`      | 12                                                      |
| `saveFestival`        | 14 or 15                                                |
| `emergencyStop`       | 17                                                      |
| `saveSlot`            | 19 or 20                                                |
| `setSlotOpen`         | 21                                                      |
| `decide`              | 23                                                      |
| `cancel`              | 24                                                      |
| `gateDay`             | 26                                                      |
| `searchGate`          | 27                                                      |
| `checkIn`             | 28                                                      |
| `checkInAgain`        | 25                                                      |
| `setDayOpen`          | 16                                                      |
| `refreshPublic`       | Some of 50 to 56: what the page shows                   |
| `refresh`             | The lists of one area                                   |
| `refreshPlaces`       | 2, or 18 for staff                                      |
| `walkIns`             | 29                                                      |
| `savePicture`         | 30 for a new file, then 32 or 33                        |
| `deletePicture`       | 34                                                      |
| `saveAnnouncement`    | 36 or 37                                                |
| `saveService`         | 39                                                      |
| `saveSettings`        | 41                                                      |
| `saveTemple`          | 42                                                      |
| `saveUser`            | 30 for a new photo, then 44 or 45                       |
| `saveRole`            | 47 or 48                                                |
| `deleteRole`          | 49                                                      |

`HttpTempleApi` picks `POST` when the id is not in its data yet, and `PUT` when it is.

## 7. How the app uses it

1. **Public pages.** The first page loads everything with call 1. Each click after that reads only what the page shows, such as 50, 51 and 52 for Festivals. The list is `PARTS_OF_PAGE` in `public/shell.ts`.
2. **Places left** come from `booked` and `left`. They are read again when someone opens the date and time choice, and when a time turns out to be full.
3. **My booking.** A visitor's browser holds only the bookings they made or found themselves.
4. **Gate** reads call 26 every 15 seconds, because several gates may work together.
5. **Staff lists** are read at sign-in, only those the role allows. After that each click reads the lists of that page again.
6. **Errors** become a `RuleError` with the code. `offline` and `slow` are made in the browser.
7. **Token.** It is kept until the tab closes. After a change of password the app signs in again by itself.

## 8. Questions to settle first

1. **Lost booking number without SMS.** Calls 7 and 8 need SMS. If the temple starts without it, hide "Forgot your booking number?" and let the office search by mobile number.
2. **Service bookings.** A devotee cannot find or cancel one today, and staff can only see the list. Is that enough?
3. **Check-in on another day.** The server refuses it, as the gate screen does. Is there any case where staff may allow it?
4. **Change log.** It is saved, but no screen shows it. Who should be able to read it?
