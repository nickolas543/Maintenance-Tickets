# Maintenance Tickets: maintenance reports with a controlled workflow

![Ticket board with a new ticket form and the Pending, In Progress and Resolved columns](docs/images/board.jpg)

## Hi, I'm Nickolas 👋

I'm a systems engineer. I build websites, web systems and applications.

This project is a maintenance ticket system I made for a technical challenge in a developer training program.

**[Open the live app](https://maintenance-tickets.up.railway.app)** · [API documentation](https://maintenance-tickets.up.railway.app/swagger/index.html)

---

## About the project

When an ATM, a UPS or a pipe fails, someone has to report it and someone has to fix it. This system replaces informal reports with tickets that follow a fixed path: **Pending → In Progress → Resolved**.

A ticket cannot skip steps, and it cannot be resolved without a diagnosis. Every change is stored in a history that shows what happened, when and who did it.

The interface is in Spanish. The code, the API and the documentation are in English.

![Ticket detail with its diagnosis and full history](docs/images/ticket-detail.jpg)

All the screenshots use sample data.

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

- **Ticket board**: a form to report a problem and three columns, one per status
- **Drag and drop** to change the status, or a button in the ticket detail
- **State machine**: only valid status changes are accepted
- **Required diagnosis**: a ticket cannot be resolved without one
- **Full history**: creation, status changes, comments and assignments are all recorded
- **Operator assignment**: each ticket can be assigned to an operator
- **Filters** by status and creation date
- **Simulated notification** on every status change, on screen and in the server log
- **Clear errors**: invalid input returns a specific message, never a generic 500
- **API documentation** generated with OpenAPI and shown in Swagger UI

## Technical highlights

- **Checked twice.** The API validates each transition to give fast, clear errors. The stored procedure checks it again while the ticket row is locked, so two operators cannot apply conflicting changes at the same time.
- **Status and history never disagree.** Each stored procedure writes both in one transaction.
- **Least privilege.** The API database user can only read tables and execute stored procedures. It cannot write to a table directly.
- **One source of truth for the rules.** The frontend does not decide which changes are valid. It sends the request and explains the answer of the API.
- **Separated layers.** Controllers handle HTTP, services hold the business rules and repositories access the database.

More detail in the design documents: [interface mockup](docs/mockup.md), [architecture](docs/architecture.md), [sequence diagrams](docs/sequence-diagram.md) and [data model](docs/data-model.md).

## Tech stack

| Layer | Technology | Why |
| --- | --- | --- |
| Frontend | React 19, TypeScript and Vite | Small reusable components, with types that match the API |
| Backend | ASP.NET Core 10 (C#) | Strong typing, built-in dependency injection and OpenAPI support |
| Data access | Dapper and MySqlConnector | Direct, readable calls to stored procedures |
| Database | MySQL (tested on 8.4 and 9.7) | Foreign keys, `CHECK` constraints, row locks and stored procedures, with simple hosting |
| Hosting | Docker and Railway | One container for the frontend and the API, with MySQL on a private network |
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
frontend/
  src/api/             API client and error messages
  src/hooks/           Loading of tickets and messages on screen
  src/components/      Form, filters, board and ticket detail
docs/                  Mockup, architecture, sequence diagrams and data model
Dockerfile             Image with the frontend and the API
PROMPTS.md             AI prompts, a required deliverable of the challenge
```

## Run it locally

You need the [.NET 10 SDK](https://dotnet.microsoft.com/download), [Node.js](https://nodejs.org) 22.12 or later, and a running MySQL server, version 8.0.16 or later. Run every command from the root of the repository.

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

The API documentation is at <http://localhost:5080/swagger>.

**4. Start the frontend** in another terminal.

```shell
npm install --prefix frontend
npm run dev --prefix frontend
```

Open <http://localhost:5173>. There is no login: the operator selected at the top is the name that appears in the history.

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

Check the frontend code:

```shell
npm run lint --prefix frontend
npm run build --prefix frontend
```

## Deployment

The `Dockerfile` builds the frontend and the API into one image, so the whole app has a single public URL. The image needs these environment variables:

| Variable | Value |
| --- | --- |
| `DB_HOST`, `DB_PORT`, `DB_NAME` | Where the MySQL database is |
| `DB_USER`, `DB_PASSWORD` | A limited user like the one in the local setup, created with `'%'` instead of `'localhost'` so the container can connect |
| `PORT` | Port to listen on. The image uses 8080 if it is not set |

Load the three files in `database/` once before the first start. On Railway, the database has no public access: only the app can reach it.

## Credits

The Fractal name and visual identity belong to Fractal, the author of the challenge.
