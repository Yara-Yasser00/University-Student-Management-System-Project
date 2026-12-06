# USMS Backend (Hurghada University Portal)

.NET backend of the University Student Management System (USMS) for Hurghada University, Team Zomoroda. It serves the four portals (Student, Instructor, College Admin, University Admin) through one ASP.NET Core Web API on a SQL Server database.

## Requirements

- .NET 10 SDK (`dotnet --list-sdks`)
- SQL Server LocalDB, instance `(localdb)\MSSQLLocalDB` (`sqllocaldb info`)
- Visual Studio 2026 (optional; the .NET CLI is enough)

## Run

From the `Backend` folder (in the repository: `Team Work/Backend`):

```
dotnet run --project USMS.API --launch-profile http
```

The API answers on http://localhost:5080 (Swagger at http://localhost:5080/swagger).

In Visual Studio: open `USMS.slnx`, set `USMS.API` as the startup project, choose the `http` profile and run with Debug > Start Without Debugging (`Ctrl+F5`). Start Debugging (`F5`) also works, but it stops on API errors that are already handled.

## Frontend

The API allows requests from the Angular dev server on http://localhost:4200 (`Cors:AllowedOrigins` in `appsettings.json`). Start the backend first, then the frontend from `Team Work/Frontend`.

## Database

On the first run in Development the API creates the `USMS` database on LocalDB, applies the migrations, loads `TestData/test-data.sql` (only when the database is empty) and sets the test password. Nothing has to be run by hand.

Reset the database after pulling a new migration or a new `test-data.sql`: stop the API, drop the database, then run the API again.

```
sqlcmd -S "(localdb)\MSSQLLocalDB" -Q "ALTER DATABASE [USMS] SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE [USMS];"
```

In Visual Studio you can instead delete `USMS` in SQL Server Object Explorer (tick "Close existing connections"), or run `Drop-Database -Project USMS.Data -StartupProject USMS.Data` in the Package Manager Console.

## Sign in (development data)

The development database comes with test accounts (all data is fake). The password for all of them is `Test@2026`.

| Role | Login ID (example) |
|---|---|
| Student | `ST-2023-0104` |
| Instructor | `INS-0048` |
| College Admin | `ADM-FCAI-012` |
| University Admin | `ADM-UNI-001` |

Sign in with `POST /api/auth/login`, then use the token in Swagger's Authorize button. The token is valid for 8 hours.

## Build

```
dotnet build USMS.slnx
```

## Folders

| Path | Purpose |
|---|---|
| `USMS.slnx` | The solution (two projects) |
| `USMS.Data/` | Class library: the database model (it cannot be started on its own) |
| `USMS.Data/Entities/` | One class per table, in groups (Organisation, Catalogue, People, Registration, TeachingExams) |
| `USMS.Data/Configurations/` | Fluent API mapping, one configuration per table, in the same groups |
| `USMS.Data/Enums/` | The shared enums, stored as text |
| `USMS.Data/Migrations/` | EF Core migrations (committed; never edit a committed one, add a new one) |
| `USMS.API/` | ASP.NET Core Web API, the startup project |
| `USMS.API/Controllers/` | Endpoints by portal: Shared, Student, Instructor, College, University |
| `USMS.API/Services/` | Business logic, in the same folders |
| `USMS.API/Dtos/` | Request and response shapes, in the same folders |
| `USMS.API/Infrastructure/` | Errors, JWT, permission and account checks, JSON settings, development startup |
| `USMS.API/appsettings*.json` | Connection string, JWT settings, CORS, development test data settings |
| `TestData/test-data.sql` | Fake test data, loaded on an empty database in Development |

## API conventions

JSON is camelCase and enums are sent as text. Every error has the shape `{ code, message, fieldErrors? }` with the HTTP status (for example 400 `validation_error`, 401 `unauthorized`, 403 `permission_disabled`, 409 for conflicts). The account and college status is checked on every request (403 `account_inactive`).

## Packages

EF Core 10 (`Microsoft.EntityFrameworkCore.SqlServer`, `.Design`, `.Tools` 10.0.13), `Microsoft.AspNetCore.Authentication.JwtBearer` 10.0.13 and `Swashbuckle.AspNetCore` 10.3.0. `System.Security.Cryptography.Pkcs` 10.0.13 is referenced directly to remove the NU1902 / NU1903 warning; keep it.
