using MaintenanceTickets.Api.Domain;

namespace MaintenanceTickets.Api.Repositories;

public sealed record TicketFilter(TicketStatus? Status, DateTime? FromUtc, DateTime? ToUtc);

public interface ITicketRepository
{
    Task<IReadOnlyList<Ticket>> ListAsync(TicketFilter filter);
    Task<Ticket?> FindAsync(int id);
    Task<IReadOnlyList<TicketHistoryEvent>> ListHistoryAsync(int ticketId);
    Task<IReadOnlyList<Operator>> ListOperatorsAsync();
    Task<int> CreateAsync(string title, string assetCode, string description, string actorName);
    Task TransitionAsync(int id, TicketStatus newStatus, string? diagnosis, string? comment, string actorName);
    Task AddCommentAsync(int id, string comment, string actorName);
    Task AssignAsync(int id, int operatorId, string actorName);
}
