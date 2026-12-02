namespace USMS.API.Infrastructure;

// Cairo time helper. Every "today", "now", "isNow" and "completed" rule of the API files
// is computed in Cairo time on the server; DateTime values are stored and sent in UTC.
public static class CairoTime
{
    private static readonly TimeZoneInfo Zone = FindZone();

    private static TimeZoneInfo FindZone()
    {
        try { return TimeZoneInfo.FindSystemTimeZoneById("Africa/Cairo"); }
        catch (TimeZoneNotFoundException) { return TimeZoneInfo.FindSystemTimeZoneById("Egypt Standard Time"); }
    }

    public static DateTime Now => TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, Zone);

    public static DateOnly Today => DateOnly.FromDateTime(Now);

    public static TimeOnly TimeNow => TimeOnly.FromDateTime(Now);

    public static DateTime FromUtc(DateTime utc)
        => TimeZoneInfo.ConvertTimeFromUtc(DateTime.SpecifyKind(utc, DateTimeKind.Utc), Zone);

    public static DateTime ToUtc(DateTime cairoLocal)
        => TimeZoneInfo.ConvertTimeToUtc(DateTime.SpecifyKind(cairoLocal, DateTimeKind.Unspecified), Zone);
}
