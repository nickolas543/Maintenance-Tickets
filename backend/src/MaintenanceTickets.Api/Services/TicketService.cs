using MaintenanceTickets.Api.Contracts;
using MaintenanceTickets.Api.Domain;
using MaintenanceTickets.Api.Repositories;

namespace MaintenanceTickets.Api.Services;

public interface ITicketService
{
    Task<IReadOnlyList<Ticket>> ListAsync(string? status, DateTimeOffset? from, DateTimeOffset? to);
    Task<Ticket> GetAsync(int id);
    Task<IReadOnlyList<TicketHistoryEvent>> GetHistoryAsync(int id);
    Task<IReadOnlyList<Operator>> ListOperatorsAsync();
    Task<Ticket> CreateAsync(CreateTicketRequest request);
    Task<Ticket> TransitionAsync(int id, TransitionTicketRequest request);
    Task AddCommentAsync(int id, AddCommentRequest request);
    Task<Ticket> AssignAsync(int id, AssignTicketRequest request);
}

public sealed class TicketService(ITicketRepository repository, INotificationService notifications) : ITicketService
{
    public Task<IReadOnlyList<Ticket>> ListAsync(string? status, DateTimeOffset? from, DateTimeOffset? to)
    {
        var parsedStatus = EnumCode.TryParse<TicketStatus>(status);
        if (!string.IsNullOrEmpty(status) && parsedStatus is null)
        {
            throw new BusinessException(BusinessError.InvalidInput, "Unknown status filter.");
        }

        if (from >= to)
        {
            throw new BusinessException(BusinessError.InvalidInput, "'from' must be earlier than 'to'.");
        }

        return repository.ListAsync(new TicketFilter(parsedStatus, from?.UtcDateTime, to?.UtcDateTime));
    }

    public async Task<Ticket> GetAsync(int id) =>
        await repository.FindAsync(id)
        ?? throw new BusinessException(BusinessError.TicketNotFound, "Ticket not found.");

    public async Task<IReadOnlyList<TicketHistoryEvent>> GetHistoryAsync(int id)
    {
        await GetAsync(id);
        return await repository.ListHistoryAsync(id);
    }

    public Task<IReadOnlyList<Operator>> ListOperatorsAsync() => repository.ListOperatorsAsync();

    public async Task<Ticket> CreateAsync(CreateTicketRequest request)
    {
        var id = await repository.CreateAsync(
            request.Title, request.AssetCode, request.Description, request.ActorName);
        return await GetAsync(id);
    }

    public async Task<Ticket> TransitionAsync(int id, TransitionTicketRequest request)
    {
        var newStatus = request.NewStatus
            ?? throw new BusinessException(BusinessError.InvalidInput, "New status is required.");
        var current = await GetAsync(id);
        TicketStateMachine.EnsureCanTransition(current.Status, newStatus, request.Diagnosis);

        // The stored procedure checks again under a row lock, in case another operator acted first.
        await repository.TransitionAsync(id, newStatus, request.Diagnosis, request.Comment, request.ActorName);

        var updated = await GetAsync(id);
        await notifications.NotifyStatusChangedAsync(updated, current.Status);
        return updated;
    }

    public Task AddCommentAsync(int id, AddCommentRequest request) =>
        repository.AddCommentAsync(id, request.Comment, request.ActorName);

    public async Task<Ticket> AssignAsync(int id, AssignTicketRequest request)
    {
        var operatorId = request.OperatorId
            ?? throw new BusinessException(BusinessError.InvalidInput, "Operator is required.");
        await repository.AssignAsync(id, operatorId, request.ActorName);
        return await GetAsync(id);
    }
}
