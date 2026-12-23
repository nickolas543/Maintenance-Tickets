# Maintenance Tickets: maintenance reports with a controlled workflow

## Hi, I'm Nickolas 👋

I'm a systems engineer. I build websites, web systems and applications.

This project is a maintenance ticket system I made for a technical challenge in a developer training program.

> **Status:** the database and the API are finished and tested. The React frontend and the public deployment are next.

---

## About the project

When an ATM, a UPS or a pipe fails, someone has to report it and someone has to fix it. This system replaces informal reports with tickets that follow a fixed path: **Pending → In Progress → Resolved**.

A ticket cannot skip steps, and it cannot be resolved without a diagnosis. Every change is stored in a history that shows what happened, when and who did it.

### Endpoints

| Method | Route | What it does |
| --- | --- | --- |
| `POST` | `/api/tickets` | Create a ticket |
| `GET` | `/api/tickets?status=&from=&to=` | List tickets, filtered by status and creation date |
| `GET` | `/api/tickets/{id}` | Get one ticket |
| `GET` | `/api/tickets/{id}/history` | Get the history of a ticket |
| `POST` | `/api/tickets/{id}/transitions` | Change the status |
| `POST` | `/api/tickets/{id}/comments` | Add a comment |
| `PUT` | `/api/tickets/{id}/assignment` | Assign an operator |
| `GET` | `/api/operators` | List operators |

For example, trying to resolve a pending ticket:

```http
POST /api/tickets/1001/transitions
Content-Type: application/json

{ "newStatus": "RESOLVED", "diagnosis": "Loose cable", "actorName": "Alex Rivera" }
```

returns `409 Conflict`:

```json
{
  "title": "Conflict",
  "status": 409,
  "detail": "A ticket cannot move from PENDING to RESOLVED.",
  "code": "INVALID_TRANSITION"
}
```

## Features

- **State machine**: only valid status changes are accepted
- **Required diagnosis**: a ticket cannot be resolved without one
- **Full history**: creation, status changes, comments and assignments are all recorded
- **Operator assignment**: each ticket can be assigned to an operator
- **Filters** by status and creation date
- **Simulated notification** in the server log on every status change
- **Clear errors**: invalid input returns a specific message, never a generic 500
- **API documentation** generated with OpenAPI and shown in Swagger UI

## Technical highlights

- **Checked twice.** The API validates each transition to give fast, clear errors. The stored procedure checks it again while the ticket row is locked, so two operators cannot apply conflicting changes at the same time.
- **Status and history never disagree.** Each stored procedure writes both in one transaction.
- **Least privilege.** The API database user can only read tables and execute stored procedures. It cannot write to a table directly.
- **Separated layers.** Controllers handle HTTP, services hold the business rules and repositories access the database.

More detail in the design documents: [architecture](docs/architecture.md), [sequence diagrams](docs/sequence-diagram.md) and [data model](docs/data-model.md).

## Tech stack

| Layer | Technology | Why |
| --- | --- | --- |
| Backend | ASP.NET Core 10 (C#) | Strong typing, built-in dependency injection and OpenAPI support |
| Data access | Dapper and MySqlConnector | Direct, readable calls to stored procedures |
| Database | MySQL 8.4 | Foreign keys, `CHECK` constraints, row locks and stored procedures, with simple hosting |
| Tests | xUnit and Bash scripts | Fast rule tests, plus checks against a real database and API |

## Project structure

```text
backend/
  src/MaintenanceTickets.Api/
    Controllers/       HTTP endpoints
    Services/          Business operations and notifications
    Domain/            Models, state machine and business errors
    Repositories/      Stored procedure calls and queries
    Infrastructure/    Database settings and error handling
  tests/               Unit tests and API smoke test
database/              Schema, stored procedures, seed data and tests
docs/                  Architecture, sequence diagrams and data model
PROMPTS.md             AI prompts, a required deliverable of the challenge
```

## Run it locally

You need the [.NET 10 SDK](https://dotnet.microsoft.com/download) and a running MySQL server, version 8.0.16 or later. Run every command from the root of the repository.

**1. Create the database.** Open the MySQL client with an administrator account:

```shell
mysql -u root -p
```

Then run these lines, with a password of your choice:

```sql
CREATE DATABASE maintenance_tickets CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER 'tickets_app'@'localhost' IDENTIFIED BY 'choose-a-password';
GRANT SELECT, EXECUTE ON maintenance_tickets.* TO 'tickets_app'@'localhost';
USE maintenance_tickets;
SOURCE database/01_schema.sql
SOURCE database/02_stored_procedures.sql
SOURCE database/03_seed.sql
```

**2. Configure the environment.** Copy `.env.example` to `.env` and set `DB_PASSWORD` to the password you chose.

**3. Start the API.**

```shell
dotnet run --project backend/src/MaintenanceTickets.Api
```

Open <http://localhost:5080/swagger> to try it.

### Run the tests

Unit tests:

```shell
dotnet test backend
```

The other two are Bash scripts (on Windows, use Git Bash). The first needs the `mysql` client and an [option file](https://dev.mysql.com/doc/refman/8.4/en/option-files.html) with administrator credentials, and works in a temporary database that it deletes at the end. The second creates tickets in the database the API is using.

```shell
MYSQL_ADMIN_CNF=/path/to/admin.cnf bash database/tests/stored_procedures_test.sh
bash backend/tests/MaintenanceTickets.Tests/api_smoke_test.sh http://localhost:5080
```
