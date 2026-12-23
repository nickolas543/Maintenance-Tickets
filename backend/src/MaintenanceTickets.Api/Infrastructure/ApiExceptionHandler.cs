using MaintenanceTickets.Api.Domain;
using Microsoft.AspNetCore.Diagnostics;
using MySqlConnector;

namespace MaintenanceTickets.Api.Infrastructure;

/// <summary>Turns exceptions into problem details without leaking internal information.</summary>
public sealed class ApiExceptionHandler(IProblemDetailsService problemDetails) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(
        HttpContext context, Exception exception, CancellationToken cancellationToken)
    {
        var (status, detail) = exception switch
        {
            BusinessException business => (ToStatusCode(business.Error), business.Message),
            MySqlException { ErrorCode: MySqlErrorCode.UnableToConnectToHost } =>
                (StatusCodes.Status503ServiceUnavailable, "The database is not available. Try again later."),
            _ => (StatusCodes.Status500InternalServerError, "An unexpected error occurred.")
        };

        context.Response.StatusCode = status;
        return await problemDetails.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = context,
            ProblemDetails =
            {
                Status = status,
                Detail = detail,
                Extensions = { ["code"] = (exception as BusinessException)?.Error.ToCode() }
            }
        });
    }

    private static int ToStatusCode(BusinessError error) => error switch
    {
        BusinessError.TicketNotFound or BusinessError.OperatorNotFound => StatusCodes.Status404NotFound,
        BusinessError.InvalidTransition or BusinessError.TicketAlreadyResolved => StatusCodes.Status409Conflict,
        BusinessError.DiagnosisRequired => StatusCodes.Status422UnprocessableEntity,
        _ => StatusCodes.Status400BadRequest
    };
}
