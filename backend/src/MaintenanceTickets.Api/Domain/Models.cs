namespace MaintenanceTickets.Api.Domain;

public enum TicketStatus
{
    Pending,
    InProgress,
    Resolved
}

public enum TicketEventType
{
    Created,
    StatusChanged,
    Commented,
    Assigned
}

public sealed record Operator(int Id, string FullName);

public sealed record Ticket(
    int Id,
    string Title,
    string AssetCode,
    string Description,
    TicketStatus Status,
    string? Diagnosis,
    Operator? AssignedOperator,
    DateTime CreatedAt,
    DateTime UpdatedAt,
    DateTime? ResolvedAt);

public sealed record TicketHistoryEvent(
    long Id,
    TicketEventType EventType,
    TicketStatus? FromStatus,
    TicketStatus? ToStatus,
    string? Comment,
    string ActorName,
    DateTime CreatedAt);
