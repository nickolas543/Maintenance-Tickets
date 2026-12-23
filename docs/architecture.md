# Architecture

```mermaid
flowchart LR
    Browser["React app"] -->|"HTTPS / JSON"| Controllers
    subgraph API["ASP.NET Core API"]
        Controllers --> Services["Services and state machine"]
        Services --> Repositories
        Services --> Notifier["Notification service (simulated)"]
    end
    Repositories -->|"Stored procedures and queries"| DB[("MySQL")]
```

| Layer | Responsibility |
|---|---|
| Controllers | HTTP only: receive requests and return responses |
| Services | Business rules, including the ticket state machine |
| Repositories | Database access with Dapper |
| Exception middleware | Turn business errors into consistent HTTP responses |
| Stored procedures | Atomic writes and a final check of every transition |

## State machine

```mermaid
stateDiagram-v2
    [*] --> PENDING: Ticket created
    PENDING --> IN_PROGRESS: Operator starts work
    IN_PROGRESS --> RESOLVED: Diagnosis provided
    RESOLVED --> [*]
```

Any other transition is rejected, including `PENDING` to `RESOLVED`.

## API

| Method | Route | Purpose |
|---|---|---|
| `POST` | `/api/tickets` | Create a ticket |
| `GET` | `/api/tickets?status=&from=&to=` | List and filter tickets |
| `GET` | `/api/tickets/{id}` | Get one ticket |
| `GET` | `/api/tickets/{id}/history` | Get the ticket history |
| `POST` | `/api/tickets/{id}/transitions` | Change the status |
| `POST` | `/api/tickets/{id}/comments` | Add a comment |
| `PUT` | `/api/tickets/{id}/assignment` | Assign an operator |
| `GET` | `/api/operators` | List operators |

## Error mapping

| Database error | Meaning | HTTP status |
|---|---|---|
| 50001 | Ticket not found | 404 |
| 50002 | Invalid transition | 409 |
| 50003 | Diagnosis required | 422 |
| 50004 | Operator not found | 404 |
| 50005 | Required value missing | 400 |
| 50006 | Ticket already resolved | 409 |
