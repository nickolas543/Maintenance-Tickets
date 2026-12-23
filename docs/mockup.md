# Interface mockup

These are the screens of the system, which you can also try in the
[live app](https://maintenance-tickets.up.railway.app). They start from the reference prototype of the challenge and keep
the Fractal identity. The interface is in Spanish, and all the names and tickets are sample data.

## 1. Ticket board

Everything needed to report and follow a problem is on one screen.

![Mockup of the ticket board: a new ticket form, filters, and the Pending, In Progress and Resolved columns, with a card being dragged](images/mockup-board.png)

1. **Current operator.** The name that appears in the history. It replaces a login.
2. **New ticket.** Four fields: title, equipment, description and who reports it.
3. **Filters.** By status and creation date.
4. **Three columns.** One per status, with the number of tickets in each one.
5. **Drag and drop.** Moving a card changes its status, and the target column is highlighted.

## 2. Ticket detail

Selecting a card opens its detail. The main button shows the next step until the ticket is resolved.

![Mockup of a ticket in progress with its diagnosis field, and of the same ticket once resolved with its full history](images/mockup-ticket.png)

1. **Assigned operator.** It can change until the ticket is resolved.
2. **Diagnosis.** Required to resolve the ticket.
3. **Comments.** Progress notes that stay in the history.
4. **Result.** The diagnosis stands out once the ticket is resolved.
5. **History.** Every change, with who did it and when.

## 3. Messages and small screens

Errors say what to do next. On a phone, the columns are stacked.

![Mockup of three phone screens: a form with missing information, a rejected change, and the board with a notification](images/mockup-phone.png)

1. **Missing information.** The message appears next to each empty field.
2. **Change not allowed.** The ticket stays as it was, and the message explains why.
3. **Stacked columns.** The status can also be changed from the detail, without dragging.
4. **Simulated notification.** It confirms every status change.

## Design decisions

- The full history is always visible in the detail of each ticket.
- Rejected changes are explained in plain language.
- The board works on a phone and with a keyboard, not only with drag and drop.
