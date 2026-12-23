using MySqlConnector;

namespace MaintenanceTickets.Api.Infrastructure;

public static class DatabaseSettings
{
    /// <summary>Builds the connection string from environment variables and fails at startup if one is missing.</summary>
    public static string GetConnectionString(IConfiguration configuration)
    {
        string Require(string key) => configuration[key] is { Length: > 0 } value
            ? value
            : throw new InvalidOperationException($"Environment variable {key} is required. See .env.example.");

        return new MySqlConnectionStringBuilder
        {
            Server = Require("DB_HOST"),
            Port = uint.Parse(Require("DB_PORT")),
            Database = Require("DB_NAME"),
            UserID = Require("DB_USER"),
            Password = Require("DB_PASSWORD"),
            DateTimeKind = MySqlDateTimeKind.Utc
        }.ConnectionString;
    }
}
