using System.Text.Json;

namespace MaintenanceTickets.Api.Domain;

/// <summary>Converts enums to and from the codes shared by the API and the database, such as IN_PROGRESS.</summary>
public static class EnumCode
{
    public static string ToCode<T>(this T value) where T : struct, Enum =>
        JsonNamingPolicy.SnakeCaseUpper.ConvertName(value.ToString());

    public static T? TryParse<T>(string? code) where T : struct, Enum
    {
        foreach (var value in Enum.GetValues<T>())
        {
            if (value.ToCode() == code)
            {
                return value;
            }
        }

        return null;
    }

    public static T Parse<T>(string code) where T : struct, Enum =>
        TryParse<T>(code) ?? throw new FormatException($"Unknown {typeof(T).Name} code '{code}'.");
}
