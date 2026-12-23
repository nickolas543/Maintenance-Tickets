using System.Data;
using Dapper;
using MaintenanceTickets.Api.Domain;
using MySqlConnector;

namespace MaintenanceTickets.Api.Repositories;

/// <summary>Reads with plain queries and writes only through stored procedures.</summary>
public sealed class TicketRepository(MySqlDataSource dataSource) : ITicketRepository
{
    private const string SelectTickets = """
        SELECT t.id AS Id, t.title AS Title, t.asset_code AS AssetCode, t.description AS Description,
               t.status AS Status, t.diagnosis AS Diagnosis, t.assigned_operator_id AS OperatorId,
               o.full_name AS OperatorName, t.created_at AS CreatedAt, t.updated_at AS UpdatedAt,
               t.resolved_at AS ResolvedAt
        FROM tickets t
        LEFT JOIN operators o ON o.id = t.assigned_operator_id
        """;

    // Error numbers raised by database/02_stored_procedures.sql.
    private static readonly Dictionary<int, BusinessError> BusinessErrors = new()
    {
        [50001] = BusinessError.TicketNotFound,
        [50002] = BusinessError.InvalidTransition,
        [50003] = BusinessError.DiagnosisRequired,
        [50004] = BusinessError.OperatorNotFound,
        [50005] = BusinessError.InvalidInput,
        [50006] = BusinessError.TicketAlreadyResolved
    };

    public async Task<IReadOnlyList<Ticket>> ListAsync(TicketFilter filter)
    {
        const string where = """

            WHERE (@Status IS NULL OR t.status = @Status)
              AND (@FromUtc IS NULL OR t.created_at >= @FromUtc)
              AND (@ToUtc IS NULL OR t.created_at < @ToUtc)
            ORDER BY t.created_at DESC, t.id DESC
            """;

        await using var connection = await dataSource.OpenConnectionAsync();
        var rows = await connection.QueryAsync<TicketRow>(
            SelectTickets + where,
            new { Status = filter.Status?.ToCode(), filter.FromUtc, filter.ToUtc });
        return rows.Select(row => row.ToTicket()).ToList();
    }

    public async Task<Ticket?> FindAsync(int id)
    {
        await using var connection = await dataSource.OpenConnectionAsync();
        var row = await connection.QuerySingleOrDefaultAsync<TicketRow>(
            SelectTickets + "\nWHERE t.id = @id", new { id });
        return row?.ToTicket();
    }

    public async Task<IReadOnlyList<TicketHistoryEvent>> ListHistoryAsync(int ticketId)
    {
        const string sql = """
            SELECT id AS Id, event_type AS EventType, from_status AS FromStatus, to_status AS ToStatus,
                   comment AS Comment, actor_name AS ActorName, created_at AS CreatedAt
            FROM ticket_history
            WHERE ticket_id = @ticketId
            ORDER BY id
            """;

        await using var connection = await dataSource.OpenConnectionAsync();
        var rows = await connection.QueryAsync<HistoryRow>(sql, new { ticketId });
        return rows.Select(row => row.ToEvent()).ToList();
    }

    public async Task<IReadOnlyList<Operator>> ListOperatorsAsync()
    {
        await using var connection = await dataSource.OpenConnectionAsync();
        var rows = await connection.QueryAsync<OperatorRow>(
            "SELECT id AS Id, full_name AS FullName FROM operators ORDER BY full_name");
        return rows.Select(row => new Operator(row.Id, row.FullName)).ToList();
    }

    public Task<int> CreateAsync(string title, string assetCode, string description, string actorName) =>
        CallAsync(connection => connection.QuerySingleAsync<int>(
            "sp_create_ticket",
            new { p_title = title, p_asset_code = assetCode, p_description = description, p_actor_name = actorName },
            commandType: CommandType.StoredProcedure));

    public Task TransitionAsync(int id, TicketStatus newStatus, string? diagnosis, string? comment, string actorName) =>
        ExecuteAsync("sp_transition_ticket", new
        {
            p_ticket_id = id,
            p_new_status = newStatus.ToCode(),
            p_diagnosis = diagnosis,
            p_comment = comment,
            p_actor_name = actorName
        });

    public Task AddCommentAsync(int id, string comment, string actorName) =>
        ExecuteAsync("sp_add_ticket_comment", new { p_ticket_id = id, p_comment = comment, p_actor_name = actorName });

    public Task AssignAsync(int id, int operatorId, string actorName) =>
        ExecuteAsync("sp_assign_ticket", new { p_ticket_id = id, p_operator_id = operatorId, p_actor_name = actorName });

    private Task ExecuteAsync(string procedure, object parameters) =>
        CallAsync(connection => connection.ExecuteAsync(
            procedure, parameters, commandType: CommandType.StoredProcedure));

    private async Task<T> CallAsync<T>(Func<MySqlConnection, Task<T>> call)
    {
        await using var connection = await dataSource.OpenConnectionAsync();
        try
        {
            return await call(connection);
        }
        catch (MySqlException exception) when (BusinessErrors.TryGetValue(exception.Number, out var error))
        {
            throw new BusinessException(error, exception.Message);
        }
    }

    private sealed class TicketRow
    {
        public int Id { get; init; }
        public string Title { get; init; } = "";
        public string AssetCode { get; init; } = "";
        public string Description { get; init; } = "";
        public string Status { get; init; } = "";
        public string? Diagnosis { get; init; }
        public int? OperatorId { get; init; }
        public string? OperatorName { get; init; }
        public DateTime CreatedAt { get; init; }
        public DateTime UpdatedAt { get; init; }
        public DateTime? ResolvedAt { get; init; }

        public Ticket ToTicket() => new(
            Id, Title, AssetCode, Description, EnumCode.Parse<TicketStatus>(Status), Diagnosis,
            OperatorId is { } operatorId ? new Operator(operatorId, OperatorName!) : null,
            CreatedAt, UpdatedAt, ResolvedAt);
    }

    private sealed class HistoryRow
    {
        public long Id { get; init; }
        public string EventType { get; init; } = "";
        public string? FromStatus { get; init; }
        public string? ToStatus { get; init; }
        public string? Comment { get; init; }
        public string ActorName { get; init; } = "";
        public DateTime CreatedAt { get; init; }

        public TicketHistoryEvent ToEvent() => new(
            Id, EnumCode.Parse<TicketEventType>(EventType), EnumCode.TryParse<TicketStatus>(FromStatus),
            EnumCode.TryParse<TicketStatus>(ToStatus), Comment, ActorName, CreatedAt);
    }

    private sealed class OperatorRow
    {
        public int Id { get; init; }
        public string FullName { get; init; } = "";
    }
}
