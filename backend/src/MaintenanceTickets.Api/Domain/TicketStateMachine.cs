namespace MaintenanceTickets.Api.Domain;

/// <summary>Single source of truth in the API for how a ticket may move between statuses.</summary>
public static class TicketStateMachine
{
    private static readonly Dictionary<TicketStatus, TicketStatus[]> AllowedTransitions = new()
    {
        [TicketStatus.Pending] = [TicketStatus.InProgress],
        [TicketStatus.InProgress] = [TicketStatus.Resolved],
        [TicketStatus.Resolved] = []
    };

    public static void EnsureCanTransition(TicketStatus current, TicketStatus next, string? diagnosis)
    {
        if (!AllowedTransitions[current].Contains(next))
        {
            throw new BusinessException(
                BusinessError.InvalidTransition,
                $"A ticket cannot move from {current.ToCode()} to {next.ToCode()}.");
        }

        if (next == TicketStatus.Resolved && string.IsNullOrWhiteSpace(diagnosis))
        {
            throw new BusinessException(
                BusinessError.DiagnosisRequired,
                "A diagnosis is required to resolve a ticket.");
        }
    }
}
