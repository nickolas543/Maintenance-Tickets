using MaintenanceTickets.Api.Contracts;
using MaintenanceTickets.Api.Domain;
using MaintenanceTickets.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace MaintenanceTickets.Api.Controllers;

[ApiController]
[Route("api/tickets")]
public sealed class TicketsController(ITicketService tickets) : ControllerBase
{
    [HttpGet]
    [EndpointSummary("List tickets, newest first")]
    [EndpointDescription("Filter by status (PENDING, IN_PROGRESS, RESOLVED) and creation date: from is inclusive, to is exclusive.")]
    public Task<IReadOnlyList<Ticket>> List(string? status, DateTimeOffset? from, DateTimeOffset? to) =>
        tickets.ListAsync(status, from, to);

    [HttpGet("{id:int:min(1)}")]
    [EndpointSummary("Get a ticket")]
    [ProducesResponseType<Ticket>(200), ProducesResponseType<ProblemDetails>(404)]
    public Task<Ticket> Get(int id) => tickets.GetAsync(id);

    [HttpGet("{id:int:min(1)}/history")]
    [EndpointSummary("Get the history of a ticket, oldest first")]
    [ProducesResponseType<IReadOnlyList<TicketHistoryEvent>>(200), ProducesResponseType<ProblemDetails>(404)]
    public Task<IReadOnlyList<TicketHistoryEvent>> GetHistory(int id) => tickets.GetHistoryAsync(id);

    [HttpPost]
    [EndpointSummary("Create a ticket")]
    [ProducesResponseType<Ticket>(201), ProducesResponseType<ValidationProblemDetails>(400)]
    public async Task<IActionResult> Create(CreateTicketRequest request)
    {
        var ticket = await tickets.CreateAsync(request);
        return CreatedAtAction(nameof(Get), new { id = ticket.Id }, ticket);
    }

    [HttpPost("{id:int:min(1)}/transitions")]
    [EndpointSummary("Change the status of a ticket")]
    [EndpointDescription("Allowed: PENDING to IN_PROGRESS, and IN_PROGRESS to RESOLVED with a diagnosis.")]
    [ProducesResponseType<Ticket>(200), ProducesResponseType<ValidationProblemDetails>(400)]
    [ProducesResponseType<ProblemDetails>(404), ProducesResponseType<ProblemDetails>(409)]
    [ProducesResponseType<ProblemDetails>(422)]
    public Task<Ticket> Transition(int id, TransitionTicketRequest request) => tickets.TransitionAsync(id, request);

    [HttpPost("{id:int:min(1)}/comments")]
    [EndpointSummary("Add a comment to the ticket history")]
    [ProducesResponseType(204), ProducesResponseType<ProblemDetails>(404)]
    public async Task<IActionResult> AddComment(int id, AddCommentRequest request)
    {
        await tickets.AddCommentAsync(id, request);
        return NoContent();
    }

    [HttpPut("{id:int:min(1)}/assignment")]
    [EndpointSummary("Assign a ticket to an operator")]
    [ProducesResponseType<Ticket>(200), ProducesResponseType<ProblemDetails>(404)]
    [ProducesResponseType<ProblemDetails>(409)]
    public Task<Ticket> Assign(int id, AssignTicketRequest request) => tickets.AssignAsync(id, request);
}
