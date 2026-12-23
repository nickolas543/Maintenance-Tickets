using System.ComponentModel.DataAnnotations;
using MaintenanceTickets.Api.Domain;

namespace MaintenanceTickets.Api.Contracts;

// Length limits match the column sizes in database/01_schema.sql.

public sealed record CreateTicketRequest(
    [Required, StringLength(120)] string Title,
    [Required, StringLength(30)] string AssetCode,
    [Required, StringLength(1000)] string Description,
    [Required, StringLength(80)] string ActorName);

public sealed record TransitionTicketRequest(
    [Required] TicketStatus? NewStatus,
    [StringLength(1000)] string? Diagnosis,
    [StringLength(1000)] string? Comment,
    [Required, StringLength(80)] string ActorName);

public sealed record AddCommentRequest(
    [Required, StringLength(1000)] string Comment,
    [Required, StringLength(80)] string ActorName);

public sealed record AssignTicketRequest(
    [Required, Range(1, int.MaxValue)] int? OperatorId,
    [Required, StringLength(80)] string ActorName);
