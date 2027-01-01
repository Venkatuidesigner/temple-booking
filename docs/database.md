# Database tables

Tables for the real server, in SQL Server. They hold the same data as the sample JSON in `webUI/public/data`. The APIs that use them are in [api.md](api.md).

The script that creates them is [webapi/database.sql](../webapi/database.sql). It is made from the classes in `webapi/TempleBooking.Api/Data`, and has not been run on a real SQL Server yet.

## Tables at a glance

| #   | Table                 | Holds                                    | Sample file                      |
| --- | --------------------- | ---------------------------------------- | -------------------------------- |
| 1   | `temple`              | Name, address, phone, map. One row.      | `temple.json`                    |
| 2   | `temple_hours`        | Opening hours                            | `temple.json`                    |
| 3   | `settings`            | Booking rules. One row.                  | `settings.json`                  |
| 4   | `roles`               | Built-in and custom roles                | built-in roles are in `rules.ts` |
| 5   | `role_areas`          | The pages each role opens                | built-in roles are in `rules.ts` |
| 6   | `users`               | Staff who can sign in                    | `users.json`                     |
| 7   | `pictures`            | Festival and gallery pictures            | `pictures.json`                  |
| 8   | `festivals`           | Festivals                                | `festivals.json`                 |
| 9   | `festival_activities` | The activity list of a festival          | `festivals.json`                 |
| 10  | `festival_dates`      | Festival days, with the booking switch   | `festivals.json`                 |
| 11  | `slots`               | Time slots, capacity and walk-ins        | `slots.json`                     |
| 12  | `bookings`            | Festival visits                          | `bookings.json`                  |
| 13  | `services`            | Poojas and services                      | `services.json`                  |
| 14  | `service_dates`       | The days a service is offered            | `services.json`                  |
| 15  | `service_bookings`    | Bookings for a service                   | none, starts empty               |
| 16  | `announcements`       | Notices on the website                   | `announcements.json`             |
| 17  | `audit_log`           | Who changed what                         | `audit.json`                     |
| 18  | `one_time_codes`      | Codes sent by SMS. Needed only with SMS. | none                             |

## How they connect

```mermaid
erDiagram
  temple ||--o{ temple_hours : has
  roles ||--o{ role_areas : opens
  roles ||--o{ users : "given to"
    pictures |o--o{ festivals : "shown on"
  festivals ||--o{ festival_activities : lists
  festivals ||--|{ festival_dates : "held on"
  festival_dates ||--o{ slots : "divided into"
  slots ||--o{ bookings : takes
  services ||--o{ service_dates : "offered on"
  service_dates ||--o{ service_bookings : takes
```

## Common rules

- Text in two languages has two columns, such as `name_ta` and `name_en`. Both are `nvarchar`, which Tamil needs.
- Ids are short text, as in the app. A festival id is part of its page address.
- Dates and times are India time. The server itself may run on another time zone, so the API sets every time and the tables have no default for it.
- Places left are never stored. They are always counted from `bookings`, so the number cannot go wrong.

## Columns in every table

All 18 tables have these five. The API fills them, so no screen has to send them.

| Column          | Type         | Empty | Notes                                        |
| --------------- | ------------ | ----- | -------------------------------------------- |
| `created_date`  | datetime2(0) | No    | When the row was made                        |
| `created_by`    | varchar(40)  | No    | The id of the user, or `devotee` or `system` |
| `modified_date` | datetime2(0) | Yes   | The last change. Empty until then            |
| `modified_by`   | varchar(40)  | Yes   | Who made the last change                     |
| `is_active`     | bit          | No    | `0` when it was taken out or switched off    |

Removing a picture, role, festival day or slot sets `is_active` to `0`. The row stays, so old bookings still find what they point to. Only used SMS codes are really deleted.

For a booking, `is_active` stays `1`. Its `status` says whether it was cancelled.

## Main tables

### bookings

| Column          | Type          | Empty | Notes                                                        |
| --------------- | ------------- | ----- | ------------------------------------------------------------ |
| `ref`           | varchar(12)   | No    | Key. `OAT-AB2C3`                                             |
| `request_key`   | varchar(40)   | No    | Unique. Stops a retry from booking twice                     |
| `slot_id`       | varchar(40)   | No    | `slots.id`                                                   |
| `festival_id`   | varchar(40)   | No    | Same as the slot. Kept here for the one-booking rule         |
| `visit_date`    | date          | No    | Same as the slot                                             |
| `name`          | nvarchar(80)  | Yes   | Emptied after the retention days                             |
| `mobile`        | char(10)      | Yes   | Emptied after the retention days                             |
| `email`         | nvarchar(120) | Yes   | Optional. Emptied after the retention days                   |
| `note`          | nvarchar(200) | Yes   | Optional. Emptied after the retention days                   |
| `people`        | int           | No    | 1 or more                                                    |
| `needs_help`    | bit           | No    | `assist` in the app                                          |
| `status`        | varchar(20)   | No    | `pending`, `confirmed`, `checkedin`, `cancelled`, `rejected` |
| `checked_in_at` | datetime2(0)  | Yes   |                                                              |
| `people_came`   | int           | Yes   | `actual` in the app. From 1 to `people`                      |
| `cancel_reason` | nvarchar(200) | Yes   | Emptied after the retention days, as it may hold a name      |

A unique index allows one active booking for each festival, date and mobile number.

### slots

| Column          | Type        | Empty | Notes                                         |
| --------------- | ----------- | ----- | --------------------------------------------- |
| `id`            | varchar(40) | No    | Key                                           |
| `festival_id`   | varchar(40) | No    | With `visit_date`, points to `festival_dates` |
| `visit_date`    | date        | No    |                                               |
| `start_time`    | time(0)     | No    |                                               |
| `end_time`      | time(0)     | No    | After the start                               |
| `capacity`      | int         | No    | Places for online booking                     |
| `walk_in_quota` | int         | No    | Places kept for people without a booking      |
| `walk_ins`      | int         | No    | Walk-ins counted so far                       |
| `is_open`       | bit         | No    |                                               |

### festivals and festival_dates

| Column                             | Type           | Empty | Notes                            |
| ---------------------------------- | -------------- | ----- | -------------------------------- |
| `festivals.id`                     | varchar(40)    | No    | Key                              |
| `festivals.picture_id`             | varchar(40)    | Yes   | `art` in the app                 |
| `festivals.status`                 | varchar(20)    | No    | `draft` or `published`           |
| `festivals.needs_approval`         | bit            | No    | The temple approves each booking |
| `festivals.name_ta`, `name_en`     | nvarchar(120)  | No    |                                  |
| `festivals.description_ta`, `_en`  | nvarchar(1000) | No    | May be an empty text             |
| `festivals.instructions_ta`, `_en` | nvarchar(1000) | No    | May be an empty text             |
| `festival_dates.festival_id`       | varchar(40)    | No    | Key, with `visit_date`           |
| `festival_dates.visit_date`        | date           | No    | Key, with `festival_id`          |
| `festival_dates.is_open`           | bit            | No    | Booking switch of the day        |
| `festival_dates.closes_at`         | datetime2(0)   | No    | Online booking stops then        |

### users

| Column          | Type          | Empty | Notes                                                        |
| --------------- | ------------- | ----- | ------------------------------------------------------------ |
| `id`            | varchar(40)   | No    | Key                                                          |
| `name`          | nvarchar(80)  | No    |                                                              |
| `username`      | varchar(30)   | No    | Unique, small letters                                        |
| `password_hash` | varchar(200)  | No    | Never the password, and never sent to the browser            |
| `token_version` | int           | No    | Goes up with each new password, so older tokens stop working |
| `role_id`       | varchar(40)   | No    | `roles.id`                                                   |
| `photo_url`     | nvarchar(300) | Yes   |                                                              |

## Saving a booking safely

Everything happens in one transaction. The lock makes a second person wait until the first booking is saved.

```sql
BEGIN TRANSACTION;

-- is_open is in no index, so SQL Server locks the row itself and not only an index.
SELECT is_open
FROM slots WITH (UPDLOCK, HOLDLOCK)
WHERE id = @slot_id AND is_active = 1;

SELECT COALESCE(SUM(people), 0) AS booked
FROM bookings
WHERE slot_id = @slot_id AND status IN ('pending', 'confirmed', 'checkedin');

-- The API checks the rules here. If a rule says no, it rolls back.

INSERT INTO bookings (ref, request_key, slot_id, festival_id, visit_date, name, mobile, people, needs_help, status, created_date, created_by, is_active)
VALUES (@ref, @request_key, @slot_id, @festival_id, @visit_date, @name, @mobile, @people, @needs_help, @status, @now, 'devotee', 1);

COMMIT;
```

- Lock the slot in the same way when its capacity changes. When a booking moves, lock both slots, the smaller id first.
- If `ux_bookings_one_active` refuses the row, answer `duplicate_mobile`.
- If `request_key` is already there, answer with that first booking.

## Work the server does every day

1. **Remove old personal details.** When `visit_date` is more than `retention_days` ago, set `name`, `mobile`, `email`, `note` and `cancel_reason` to empty. The row stays, so reports keep their totals. Do the same for the name and mobile in `service_bookings`. The privacy page promises this. `NightlyCleanup` in the API does it.
2. **Delete** rows of `one_time_codes` older than one day. `NightlyCleanup` does this too.
3. **Back up** the database, which still has to be set up on the server, to a second place. Backups still hold the old details, so delete backups after a fixed time too.

## First data

The API puts it in at the first start:

- The roles `super`, `admin` and `staff`, with `built_in = 1`.
- One row in `temple` and one in `settings`.
- One super administrator, from the `FirstAdmin` settings. The demo users exist only on a developer's computer.
