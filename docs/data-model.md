# Data model

```mermaid
erDiagram
    OPERATORS |o--o{ TICKETS : "is assigned to"
    TICKETS ||--|{ TICKET_HISTORY : "records"

    OPERATORS {
        int id PK
        varchar full_name UK
        datetime created_at
    }

    TICKETS {
        int id PK
        varchar title
        varchar asset_code
        varchar description
        enum status "PENDING, IN_PROGRESS, RESOLVED"
        varchar diagnosis "Required when RESOLVED"
        int assigned_operator_id FK "Nullable"
        datetime created_at
        datetime updated_at
        datetime resolved_at "Nullable"
    }

    TICKET_HISTORY {
        bigint id PK
        int ticket_id FK
        enum event_type "CREATED, STATUS_CHANGED, COMMENTED, ASSIGNED"
        enum from_status "Nullable"
        enum to_status "Nullable"
        varchar comment "Nullable"
        varchar actor_name
        datetime created_at
    }
```

## Relationships

- **Ticket (1) to History (N).** Every history row must belong to an existing ticket. The foreign
  key uses `ON DELETE RESTRICT`, so a ticket cannot be deleted while it has history.
- **Operator (0..1) to Ticket (N).** A ticket can be unassigned.

The foreign key guarantees that history never exists without a ticket. The opposite rule, that every
ticket has at least one history row, is guaranteed by `sp_create_ticket`, which inserts both in one
transaction.

## Integrity rules

| Rule | Enforced by |
|---|---|
| A resolved ticket has a diagnosis and a resolution date | `CHECK` constraint on `tickets` |
| A status change stores both the old and the new status | `CHECK` constraint on `ticket_history` |
| Only known statuses and event types are stored | `ENUM` columns |
| Status and history never get out of sync | One transaction per stored procedure |
