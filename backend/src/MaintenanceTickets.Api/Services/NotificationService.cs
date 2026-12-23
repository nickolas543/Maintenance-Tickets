using MaintenanceTickets.Api.Domain;

namespace MaintenanceTickets.Api.Services;

public interface INotificationService
{
    Task NotifyStatusChangedAsync(Ticket ticket, TicketStatus previousStatus);
}

/// <summary>Simulated notification: writes to the log instead of sending an email or message.</summary>
public sealed class LoggingNotificationService(ILogger<LoggingNotificationService> logger) : INotificationService
{
    public Task NotifyStatusChangedAsync(Ticket ticket, TicketStatus previousStatus)
    {
        logger.LogInformation(
            "Simulated notification: ticket {TicketId} moved from {PreviousStatus} to {Status}",
            ticket.Id, previousStatus.ToCode(), ticket.Status.ToCode());
        return Task.CompletedTask;
    }
}
