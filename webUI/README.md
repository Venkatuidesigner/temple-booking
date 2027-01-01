# Temple festival booking

Angular app for festival-day time-slot booking at a Sri Ranganathar temple: devotee website, administration and gate check-in, in Tamil and English. It gets its data from the server in [webapi](../webapi/README.md). The demo website has no server and runs on sample JSON instead.

## Run it

From this folder, `webUI`:

    npm install
    npm start        # http://localhost:4200, with the server from webapi (start that first)
    npm run start:demo    # the same website on sample data, without a server
    npm test         # booking rules, including 1,000 requests for 200 places (Node 22.18 or newer)
    npm run e2e      # opens the website in Chrome and tries everything (see below)
    npm run build         # for the temple, with the server
    npm run build:demo    # for GitHub Pages, with sample data
    npm run data     # writes the dummy JSON again

Staff sign in at `/#/login` ("Login" at the bottom of every public page). Demo users, as username / password: `kavitha` / `Temple@101` (super administrator), `murugesan` / `Temple@102` (temple administrator), `selvi` / `Gate@103` and `arun` / `Gate@104` (gate staff). Bookings to try: `OAT-DEMO2` with `9000000001` (My booking) and `OAT-GATE2` (Gate).

## The two data sources

Screens only know `TempleApi` (`core/temple-api.ts`). `core/data-source.ts` chooses who answers:

| Build               | Class            | Data                                                                                  |
| ------------------- | ---------------- | ------------------------------------------------------------------------------------- |
| `start`, `build`    | `HttpTempleApi`  | The server. `proxy.conf.mjs` passes `/api` and `/uploads` to port 5080 in development |
| the two with `demo` | `DummyTempleApi` | `public/data`, with changes kept in the browser                                       |

`src/environments` has the settings of the website:

| File                         | Used by                     |
| ---------------------------- | --------------------------- |
| `environment.ts`             | Production, `npm run build` |
| `environment.development.ts` | Development, `npm start`    |

Both are part of the website that everyone can read, so passwords and keys belong on the server.

On the temple's own web server, `/api` and `/uploads` must lead to the API, on the same address as the website.

## When a call fails

1. `core/api-interceptor.ts` handles every call. It adds the sign-in token, gives up after 20 seconds (60 for a picture) and tries a failed read twice more. It never repeats a change by itself.
2. `core/api-errors.ts` turns every problem into a `RuleError` with a code.
3. `Screen.act()` shows the Tamil or English text for that code, `e_...` in `strings.ts`, next to the form.

An ended sign-in opens the login page. If the first load fails, there is a button to try again. The gate keeps its last counts and says that they may be old. `tests/api-errors.test.ts` fails when the server has a code without a text.

## End-to-end tests

`npm run e2e` uses Playwright. It needs Chrome and the .NET 10 SDK, but nothing has to be running: it starts its own API on port 5081 and website on 4201, with a new database in `e2e/.server`. Your own data is not touched.

    npm run e2e                      # everything, in about two minutes
    npm run e2e -- gate.spec         # one file only
    npm run e2e:watch                # slowly, in a Chrome window you can watch (Mac and Linux)
    npm run e2e -- --ui              # watch each step
    npx playwright show-report       # the last result, with a picture of each failure

The public pages and booking run on a computer and a phone screen, and the gate on a phone screen. Steps used by many tests are in `e2e/support/steps.ts`.

## Dummy data

Photographs in `public/images` come from Wikimedia Commons under Creative Commons licences. Keep the credits in `src/app/shared/photos.ts` and `public/data/pictures.json` visible.

| File in `public/data`                                             | Holds                                                                                                  |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `temple.json`                                                     | Name, address, hours                                                                                   |
| `settings.json`                                                   | Booking rules, and `demoNow`, the fixed clock the app runs on                                          |
| `festivals.json`                                                  | Festivals with their dates, booking switch and closing time                                            |
| `pictures.json`                                                   | The first festival pictures. Administrators add more under Pictures; those are kept in the browser too |
| `slots.json`                                                      | Time slots with capacity and walk-in quota                                                             |
| `bookings.json`                                                   | Bookings; places left are always counted from these                                                    |
| `services.json`, `announcements.json`, `users.json`, `audit.json` | As named                                                                                               |

All names, numbers and amounts are invented. Changes made in the app are kept in the browser's localStorage. Settings > Reset sample data brings the JSON back. After editing a JSON file, reset once to see it.

## Where things are

    src/app/core/      data types, booking rules, data service, sign-in, languages
    src/app/shared/    photos, icons, QR code, ticket, people counter
    src/app/public/    devotee website
    src/app/admin/     administration
    src/app/gate/      gate check-in
    src/styles/        one design system per audience, on shared tokens

## The server

The API list and interfaces are in [docs/api.md](../docs/api.md), and the tables in [docs/database.md](../docs/database.md).

The rules in `core/rules.ts` only help the person in the browser. The server checks them again inside a database transaction, and sends each person only the bookings they may see.
