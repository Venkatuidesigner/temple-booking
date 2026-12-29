# Temple festival booking

Festival-day slot booking for Sri Ranganathar Temple, Mecheri. Angular 22, Tamil and English. There is no backend yet: the app runs on sample JSON and keeps changes in the browser. See `README.md` for setup, demo logins and the sample data files.

## What the project has

**Public website** (`src/app/public`)

- Home, festivals, festival details, temple information with map, photo gallery, help, privacy policy
- Booking in three steps: date and time, details, confirm. Ends with a QR ticket to download, print or share on WhatsApp
- My booking: find, change the time, cancel, recover a forgotten number with a one-time code (the code is shown on screen until SMS is connected)
- Poojas and services booking, which the temple can switch off
- Staff login and change password

**Administration** (`src/app/admin`)

- Dashboard, festivals, pictures, slots, bookings, reports, poojas and services, announcements
- Settings: booking rules, temple details, users, roles

**Gate** (`src/app/gate`)

- QR scan or search, check-in with the number of people who came, walk-in count

Roles: super administrator, temple administrator, gate staff, and custom roles made in the app.

## Commands

Use Node 22.22.3.

    npm start        # http://localhost:4200
    npm test         # booking rules and phone formatting
    npm run build
    npm run data     # writes public/data again from tools/make-dummy-data.mjs

Before finishing a change, run `npx prettier --check src tests tools`, `npm test` and `npm run build`.

## How it fits together

- `core/rules.ts` holds every booking rule as pure functions: data in, new data out, `RuleError` when a rule says no. Put rules here, not in screens, and test them in `tests/rules.test.ts`.
- `core/temple-api.ts` is the contract for data. `core/dummy-temple-api.ts` is the sample version. A real API replaces it in `app.config.ts`.
- `core/base.ts` has `Screen`, the base class of the pages. It gives `t()` for texts, `localText()` for data stored in both languages, `i18n` for dates and times, `rules`, and `act()` to run a command with a loader and error message.
- `core/strings.ts` holds all texts as `[English, Tamil]`. Every new text needs both.
- `core/access.ts` decides which pages a role can open.
- `shared/forms` has the form controls, built on ControlValueAccessor. `shared/slot-picker` is used for new bookings and for changing one.
- The app uses a fixed date, `demoNow` in `public/data/settings.json`. Use `api.now()`, never the real clock.
- When the shape or dates of the sample data change, raise the version in `KEY` in `dummy-temple-api.ts`, or browsers keep the old copy.

## Conventions

- The look: gold is the main colour, maroon for text and dark surfaces, ivory backgrounds. Use the names in `src/styles/_tokens.scss` and `_base.scss`, never a colour written by hand. Bootstrap's own shades in `admin/_bootstrap.scss` must match them.
- Fonts: Tiro Tamil for headings, Anek Tamil for the rest. Each holds both languages. Tiro has one weight, so do not ask for bold.
- Temple ornament (kolam, frieze, arch, pillars) lives in `src/styles/ornaments` and `_ornaments.scss`. It stays behind the content, and admin has only the sidebar kolam.
- Code should be easy to read: full names, one `const` per line, short comments that explain why.
- Standalone components with signals and `OnPush`. Templates and styles go in separate `.html` and `.scss` files, apart from very small components.
- Bootstrap is for administration only, under the `.admin` class. The public site and the gate use `src/styles`.
- Admin lists use `data-grid` (AG Grid) with sorting from the headings only. Filters go above the grid.
- Add and edit forms open in the off-canvas `drawer`.
- Reuse the shared form controls. Required fields are marked, and text fields have a placeholder and a focus placeholder.
- Success messages use SweetAlert through `core/alerts.ts`. Ask for confirmation before switching something off.
- Loading skeletons are for administration pages only, made with CSS.
- Avoid new dependencies.

## Content

- Do not invent rituals, history or customs. Festivals, dates, amounts and the phone number are samples until the temple confirms them.
- The photographs are from Wikimedia Commons and show Srirangam. Keep their credits visible.
- Never put real devotees' details or real passwords in this repository. It is public.

## Publishing

A push to `main` runs the tests, builds, and publishes to GitHub Pages (`.github/workflows/pages.yml`): https://venkatuidesigner.github.io/temple-booking/
