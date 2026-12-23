# Sequence diagrams

These diagrams follow a ticket from the person who reports a problem to the operator who solves it.
Solid arrows are requests and dashed arrows are answers. Select a diagram to see it in full size.

## 1. Reporting a problem

A user describes what is wrong. The ticket starts as **Pending**, and its history starts with it.

![Sequence diagram: the user fills in the form, the API checks the data, and sp_create_ticket saves the ticket and its first history entry in one transaction](images/sequence-create-ticket.svg)

If a required field is missing, the process stops at step 3. The API answers `400 Bad Request` with
the fields to correct, and nothing reaches the database.

## 2. Moving a ticket forward

An operator starts the work, or resolves the ticket by explaining what was wrong.

![Sequence diagram: the operator chooses the next status, the API checks that it is allowed, and sp_transition_ticket updates the status and the history in one transaction](images/sequence-change-status.svg)

The change is checked twice, at steps 5 and 7. The first check gives a quick, clear answer. The
second one runs while the ticket is locked, so two operators can never apply conflicting changes.

## 3. When a change is not allowed

There are two reasons to reject a change. In both cases the ticket and its history stay as they were.

![Sequence diagram: the API rejects a change that skips a step or has no diagnosis, and the stored procedure rejects a change when another operator acted first](images/sequence-rejected-change.svg)

- **It breaks a rule.** Going from Pending straight to Resolved returns `409 Conflict`. Resolving
  without a diagnosis returns `422 Unprocessable Entity`.
- **Someone else was faster.** The status changed between steps 3 and 8, so the stored procedure
  refuses the change and the operator sees the current board.

To keep the diagrams readable, they leave out one detail: after saving, the API reads the ticket
again so that its answer always shows what is stored.
