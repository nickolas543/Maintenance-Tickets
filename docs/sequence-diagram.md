# Sequence analysis

## 1. Create a ticket

```mermaid
sequenceDiagram
    actor User
    participant UI as Frontend (React)
    participant API as API (ASP.NET Core)
    participant DB as Database (MySQL)

    User->>UI: Fill in title, asset and description
    UI->>API: POST /api/tickets
    API->>API: Validate request
    alt Invalid input
        API-->>UI: 400 Bad Request with field errors
        UI-->>User: Show errors in the form
    else Valid input
        API->>DB: CALL sp_create_ticket
        activate DB
        DB->>DB: START TRANSACTION
        DB->>DB: INSERT ticket as PENDING
        DB->>DB: INSERT history event CREATED
        DB->>DB: COMMIT
        DB-->>API: New ticket id
        deactivate DB
        API-->>UI: 201 Created with the ticket
        UI-->>User: Show the card in the Pending column
    end
```

## 2. Change the ticket status

```mermaid
sequenceDiagram
    actor Operator
    participant UI as Frontend (React)
    participant API as API (ASP.NET Core)
    participant DB as Database (MySQL)

    Operator->>UI: Choose the next status
    UI->>API: POST /api/tickets/{id}/transitions
    API->>DB: Read the ticket
    DB-->>API: Current status
    API->>API: Check the state machine
    alt Transition not allowed
        API-->>UI: 409 Conflict
        UI-->>Operator: Explain why it was rejected
    else Resolving without a diagnosis
        API-->>UI: 422 Unprocessable Entity
        UI-->>Operator: Ask for the diagnosis
    else Allowed by the API
        API->>DB: CALL sp_transition_ticket
        activate DB
        DB->>DB: START TRANSACTION
        DB->>DB: SELECT ticket FOR UPDATE
        DB->>DB: Check the transition again
        alt Status changed in the meantime
            DB->>DB: ROLLBACK
            DB-->>API: Error 50002
            API-->>UI: 409 Conflict
            UI-->>Operator: Ask to refresh the board
        else Still valid
            DB->>DB: UPDATE ticket status
            DB->>DB: INSERT history event STATUS_CHANGED
            DB->>DB: COMMIT
            DB-->>API: Success
            deactivate DB
            API->>API: Send simulated notification
            API-->>UI: 200 OK with the updated ticket
            UI-->>Operator: Move the card and show a notification
        end
    end
```

The transition is checked twice on purpose. The API check gives fast, clear errors. The check
inside the stored procedure runs while the row is locked, so two operators acting at the same
time cannot both apply a change based on the same old status.
