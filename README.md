# Temple booking

Festival-day slot booking for Sri Ranganathar Temple, Mecheri, in Tamil and English.

| Folder                     | Holds                                                          |
| -------------------------- | -------------------------------------------------------------- |
| [webUI](webUI/README.md)   | The website, administration and gate screens, in Angular       |
| [webapi](webapi/README.md) | The server: .NET 10, SQL Server and Swagger                    |
| [docs](docs)               | The [API list](docs/api.md) and the [tables](docs/database.md) |

The website gets its data from the server. The live demo has no server, so it runs on sample data.

## Run it

First the server:

    cd webapi
    dotnet run --project TempleBooking.Api    # http://localhost:5080/swagger

Then the website, in a second terminal:

    cd webUI
    npm install
    npm start        # http://localhost:4200

To see the website without the server, use `npm run start:demo`.

Live demo: https://venkatuidesigner.github.io/temple-booking/
