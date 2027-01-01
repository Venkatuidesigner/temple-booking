# Temple festival booking

Festival-day slot booking for Sri Ranganathar Temple, Mecheri. Angular 22, Tamil and English. The app gets its data from the server in `webapi` (.NET 10, SQL Server, Swagger). The demo build on GitHub Pages runs on sample JSON and keeps changes in the browser. `webUI` is the website and `webapi` is the server. See `webUI/README.md` for setup, demo logins and the sample data files. Paths below are inside `webUI`.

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

Website, from the `webUI` folder, with Node 22.22.3:

    npm start        # http://localhost:4200, needs the server on port 5080
    npm run start:demo    # sample data, no server
    npm test         # booking rules and phone formatting
    npm run e2e      # Playwright, with its own API and database
    npm run build
    npm run build:demo    # what GitHub Pages publishes
    npm run data     # writes public/data again from tools/make-dummy-data.mjs

Before finishing a change, run `npx prettier --check src tests tools e2e`, `npm test`, `npm run e2e` and `npm run build`.

The server, from the `webapi` folder:

    dotnet run --project TempleBooking.Api    # http://localhost:5080/swagger
    dotnet test                               # full requests against the API

## How it fits together

- `core/rules.ts` holds every booking rule as pure functions: data in, new data out, `RuleError` when a rule says no. Put rules here, not in screens, and test them in `tests/rules.test.ts`.
- `core/temple-api.ts` is the contract for data. `core/http-temple-api.ts` uses the server and `core/dummy-temple-api.ts` is the sample version; change both together. `core/data-source.ts` chooses, and the `demo` configuration in `angular.json` swaps it.
- `src/environments` has `environment.ts` for production and `environment.development.ts` for development. Keep the same names in both, and no secrets.
- Every call goes through `core/api-interceptor.ts`, and every problem becomes a `RuleError` in `core/api-errors.ts`. A new error code needs an entry in `RULE_CODES` and an `e_` text.
- `core/base.ts` has `Screen`, the base class of the pages. It gives `t()` for texts, `localText()` for data stored in both languages, `i18n` for dates and times, `rules`, and `act()` to run a command with a loader and error message.
- `core/strings.ts` holds all texts as `[English, Tamil]`. Every new text needs both.
- `core/access.ts` decides which pages a role can open.
- `shared/forms` has the form controls, built on ControlValueAccessor. `shared/slot-picker` is used for new bookings and for changing one.
- The sample data uses a fixed date, `demoNow` in `public/data/settings.json`; otherwise the server's clock counts. Use `api.now()`, never the real clock.
- When the shape or dates of the sample data change, raise the version in `KEY` in `dummy-temple-api.ts`, or browsers keep the old copy.

- `webapi` repeats the rules of `rules.ts` in `Services`. Change both together. Every table has `created_date`, `created_by`, `modified_date`, `modified_by` and `is_active`, filled by `TempleDb`.

## Conventions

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

A push to `main` runs the tests, builds, and publishes the demo build to GitHub Pages (`.github/workflows/pages.yml`, in the top folder): https://venkatuidesigner.github.io/temple-booking/
