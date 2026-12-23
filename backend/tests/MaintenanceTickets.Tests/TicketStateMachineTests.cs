using MaintenanceTickets.Api.Domain;

namespace MaintenanceTickets.Tests;

public class TicketStateMachineTests
{
    [Theory]
    [InlineData(TicketStatus.Pending, TicketStatus.InProgress, null)]
    [InlineData(TicketStatus.InProgress, TicketStatus.Resolved, "Faulty card reader")]
    public void Allows_valid_transitions(TicketStatus current, TicketStatus next, string? diagnosis) =>
        TicketStateMachine.EnsureCanTransition(current, next, diagnosis);

    [Theory]
    [InlineData(TicketStatus.Pending, TicketStatus.Pending)]
    [InlineData(TicketStatus.Pending, TicketStatus.Resolved)]
    [InlineData(TicketStatus.InProgress, TicketStatus.Pending)]
    [InlineData(TicketStatus.InProgress, TicketStatus.InProgress)]
    [InlineData(TicketStatus.Resolved, TicketStatus.Pending)]
    [InlineData(TicketStatus.Resolved, TicketStatus.InProgress)]
    [InlineData(TicketStatus.Resolved, TicketStatus.Resolved)]
    public void Rejects_invalid_transitions_even_with_a_diagnosis(TicketStatus current, TicketStatus next)
    {
        var exception = Assert.Throws<BusinessException>(
            () => TicketStateMachine.EnsureCanTransition(current, next, "Diagnosis"));
        Assert.Equal(BusinessError.InvalidTransition, exception.Error);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void Requires_a_diagnosis_to_resolve(string? diagnosis)
    {
        var exception = Assert.Throws<BusinessException>(
            () => TicketStateMachine.EnsureCanTransition(TicketStatus.InProgress, TicketStatus.Resolved, diagnosis));
        Assert.Equal(BusinessError.DiagnosisRequired, exception.Error);
    }

    [Theory]
    [InlineData(TicketStatus.Pending, "PENDING")]
    [InlineData(TicketStatus.InProgress, "IN_PROGRESS")]
    [InlineData(TicketStatus.Resolved, "RESOLVED")]
    public void Status_codes_match_the_database(TicketStatus status, string code)
    {
        Assert.Equal(code, status.ToCode());
        Assert.Equal(status, EnumCode.Parse<TicketStatus>(code));
    }
}
