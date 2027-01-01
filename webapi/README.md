# Temple booking API

The server for the temple booking website: .NET 10 and SQL Server. All 56 APIs are listed in Swagger, where you can also try them.

The website in [webUI](../webUI/README.md) gets its data from here. Only the demo website on GitHub Pages still runs on sample data.

## Run it

You need the [.NET 10 SDK](https://dotnet.microsoft.com/download/dotnet/10.0).

    cd webapi
    dotnet run --project TempleBooking.Api

Swagger opens at http://localhost:5080/swagger

On your own computer it uses SQLite, a single file called `temple.db`, so no database has to be installed. It starts with the sample festivals and bookings from `webUI/public/data`, and its clock stands at 18 December 2026, 6:40 AM, like the demo website. Delete `temple.db` to start again.

## Try a staff API in Swagger

1. Open **2. Staff account**, `POST /api/auth/sign-in`, and press **Try it out**.
2. Use a demo user, such as `kavitha` / `Temple@101`.
3. Copy the `token` from the answer.
4. Press **Authorize** at the top and paste it.

## Use SQL Server

Give the API the connection once. .NET keeps it in your home folder, outside this public repository, and `dotnet run` uses it from then on:

    dotnet user-secrets set Database SqlServer --project TempleBooking.Api
    dotnet user-secrets set ConnectionStrings:Temple "<connection>" --project TempleBooking.Api

| SQL Server         | `<connection>`                                                                                                |
| ------------------ | ------------------------------------------------------------------------------------------------------------- |
| Express on Windows | `Server=localhost\SQLEXPRESS;Database=TempleBooking;Trusted_Connection=True;TrustServerCertificate=True`      |
| With a login       | `Server=localhost,1433;Database=TempleBooking;User Id=<name>;Password=<password>;TrustServerCertificate=True` |

The tables are created at the first start. To create them by hand, run `database.sql` in an empty database. With `sqlcmd`, add `-I`.

To go back to SQLite, run `dotnet user-secrets clear --project TempleBooking.Api`.

On a Mac, SQL Server runs in a container, for example with Docker Desktop or Colima and the image `mcr.microsoft.com/mssql/server:2022-latest`.

## Tests

    dotnet test

The tests start the whole API and send real requests to it, on a new SQLite file each time. To run the same tests on SQL Server, set `TEST_SQLSERVER` to a connection text without a database name. Each run makes its own databases and removes them. Do this before the API goes live: SQLite lets one change run at a time, so only SQL Server really tests the locking.

`FullStoryTests` follows one visit from a new festival to the gate and the office list.

## On the real server

| Setting                                        | Value                                                          |
| ---------------------------------------------- | -------------------------------------------------------------- |
| `ASPNETCORE_ENVIRONMENT`                       | `Production`. Swagger and the sample data are then off         |
| `ConnectionStrings__Temple`                    | The SQL Server connection                                      |
| `Jwt__Key`                                     | A secret text of at least 32 letters, for the sign-in tokens   |
| `FirstAdmin__Username`, `__Password`, `__Name` | The first super administrator. Needed for the first start only |

Uploaded pictures are kept in the folder `uploads` next to the API. Set `Uploads__Folder` to use another one.

Keep the settings on the server, never in this repository. It is public.

SMS is not connected. Until a class for the SMS company replaces `NoSms` in `Program.cs`, the API for one-time codes answers `sms_off`.

## Where things are

| Folder        | Holds                                                      |
| ------------- | ---------------------------------------------------------- |
| `Controllers` | The address of each API                                    |
| `Models`      | What goes in and comes out as JSON                         |
| `Services`    | The rules, such as who may book and when                   |
| `Data`        | Tables, migrations and the first data                      |
| `Security`    | Sign-in tokens, who may use which API, and limits on tries |

To follow one booking through the code:

1. `Controllers/BookingsController.cs`, `Book`, receives the JSON as a `BookingInput`.
2. `Services/BookingService.cs`, `Book`, checks the rules. When one says no, it throws a `RuleException` with a code such as `slot_full`.
3. `Data/TempleDb.cs`, `InOneStep`, saves the booking and its line in the change log together.
4. `Services/Mapping.cs` turns the saved row into the JSON answer.
5. `Program.cs` turns a `RuleException` into the error answer, in one place for every API.

A class ending in `Row` is a table. A class ending in `Input` is what the app sends.

After changing a table, make a migration and the script again:

    dotnet tool install --global dotnet-ef
    dotnet ef migrations add NameOfTheChange --project TempleBooking.Api -o Data/Migrations
    dotnet ef migrations script --idempotent --project TempleBooking.Api -o database.sql
