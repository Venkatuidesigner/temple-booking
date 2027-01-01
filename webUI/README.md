# Temple festival booking

Angular app for festival-day time-slot booking at a Sri Ranganathar temple: devotee website, administration and gate check-in, in Tamil and English. It runs on dummy JSON. The server is in [webapi](../webapi/README.md) and is not connected to the app yet.

## Run it

From this folder, `webUI`:

    npm install
    npm start        # http://localhost:4200
    npm test         # booking rules, including 1,000 requests for 200 places (Node 22.18 or newer)
    npm run build
    npm run data     # writes the dummy JSON again

Staff sign in at `/#/login` ("Login" at the bottom of every public page). Demo users, as username / password: `kavitha` / `Temple@101` (super administrator), `murugesan` / `Temple@102` (temple administrator), `selvi` / `Gate@103` and `arun` / `Gate@104` (gate staff). Bookings to try: `OAT-DEMO2` with `9000000001` (My booking) and `OAT-GATE2` (Gate).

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

## Connecting the ASP.NET Core API

The API list and interfaces are in [docs/api.md](../docs/api.md), and the tables in [docs/database.md](../docs/database.md).

1. Write `HttpTempleApi extends TempleApi` (`core/temple-api.ts`) that calls the REST API.
2. Swap the provider in `app.config.ts`.
3. Check passwords on the server in `signIn`, return a token, and remove the demo passwords from `core/dummy-temple-api.ts`.

The rules in `core/rules.ts` describe what the API must enforce. The browser copy only helps the user; the server must check again inside a database transaction. The API must also send each user only the bookings they may see. The dummy version loads all of them.
