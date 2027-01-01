# Temple booking

Festival-day slot booking for Sri Ranganathar Temple, Mecheri, in Tamil and English.

| Folder                     | Holds                                                          |
| -------------------------- | -------------------------------------------------------------- |
| [webUI](webUI/README.md)   | The website, administration and gate screens, in Angular       |
| [webapi](webapi/README.md) | The server: .NET 10, SQL Server and Swagger                    |
| [docs](docs)               | The [API list](docs/api.md) and the [tables](docs/database.md) |

The website runs on sample data and is not connected to the server yet.

## Run the website

    cd webUI
    npm install
    npm start        # http://localhost:4200

## Run the server

    cd webapi
    dotnet run --project TempleBooking.Api    # http://localhost:5080/swagger

Live demo: https://venkatuidesigner.github.io/temple-booking/
