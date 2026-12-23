# Data model

Each ticket keeps its own history: one ticket has many history entries, and every entry belongs to
one ticket. Select the diagram to see it in full size.

![Data model: one operator can have many tickets, a ticket may have no operator, and one ticket has many history entries](images/data-model.svg)

**PK** is the primary key, **FK** a foreign key and **UQ** a unique value. Fields marked *optional*
can be empty.

## Tables

- **`tickets`** holds the current state of each problem. Its status is `PENDING`, `IN_PROGRESS` or
  `RESOLVED`.
- **`ticket_history`** tells the story of a ticket: what happened, when and who did it. Each entry is
  `CREATED`, `STATUS_CHANGED`, `COMMENTED` or `ASSIGNED`.
- **`operators`** lists the people who solve the problems.

## Relationships

- **One ticket, many history entries (1 to N).** A foreign key guarantees that no entry exists without
  its ticket. It uses `ON DELETE RESTRICT`, so a ticket with history cannot be deleted.
- **One operator, many tickets (0..1 to 0..N).** A ticket can wait without an operator, and an
  operator can have no tickets.

The database does not force a ticket to have history on its own. `sp_create_ticket` takes care of it
by saving the ticket and its first entry in the same transaction.

## Integrity rules

| Rule | Enforced by |
|---|---|
| A resolved ticket has a diagnosis and a resolution date | `CHECK` constraint on `tickets` |
| A status change stores both the old and the new status | `CHECK` constraint on `ticket_history` |
| Only known statuses and event types are stored | `ENUM` columns |
| Status and history never get out of sync | One transaction per stored procedure |
