namespace MaintenanceTickets.Api.Domain;

public enum BusinessError
{
    TicketNotFound,
    OperatorNotFound,
    InvalidTransition,
    DiagnosisRequired,
    TicketAlreadyResolved,
    InvalidInput
}

/// <summary>An expected business rule violation. The HTTP layer decides how to present it.</summary>
public sealed class BusinessException(BusinessError error, string message) : Exception(message)
{
    public BusinessError Error { get; } = error;
}
