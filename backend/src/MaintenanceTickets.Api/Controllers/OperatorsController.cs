using MaintenanceTickets.Api.Domain;
using MaintenanceTickets.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace MaintenanceTickets.Api.Controllers;

[ApiController]
[Route("api/operators")]
public sealed class OperatorsController(ITicketService tickets) : ControllerBase
{
    [HttpGet]
    [EndpointSummary("List operators")]
    public Task<IReadOnlyList<Operator>> List() => tickets.ListOperatorsAsync();
}
