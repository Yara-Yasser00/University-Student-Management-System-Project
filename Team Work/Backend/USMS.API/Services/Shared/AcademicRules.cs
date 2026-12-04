using USMS.Data.Enums;

namespace USMS.API.Services.Shared;

// Fixed rules and small calculations shared by every role
// (9c to 9j, rules 14).
public static class AcademicRules
{
    public const decimal PassMark = 60m;               // total 60 or more passes
    public const int GoodAttendancePercent = 85;        // "Good" from 85 (constant, rules 14)
    public const int GroupMeetingHours = 2;             // a Section / Lab lasts 2 hours (9f)
    public const int LowAttendancePercent = 80;         // advisor pulse: attendance below 80 (9i, rules 14)
    public const decimal LowGpa = 2.50m;                // advisor pulse: cumulative GPA below 2.50 (9i, rules 14)

    // Grade components and their limits (rules 14, 9m): Attendance 10, Practical 20, Midterm 30, Oral 10, Final 30.
    public const decimal MaxAttendanceMark = 10m;
    public const decimal MaxPracticalMark = 20m;
    public const decimal MaxMidtermMark = 30m;
    public const decimal MaxOralMark = 10m;
    public const decimal MaxFinalMark = 30m;

    // Rounded half up (84.5 gives 85).
    public static int RoundPercent(int part, int whole)
        => whole == 0 ? 0 : (int)Math.Round(part * 100m / whole, MidpointRounding.AwayFromZero);

    public static decimal RoundGpa(decimal value)
        => Math.Round(value, 2, MidpointRounding.AwayFromZero);

    // Lecture end = start + credit hours (one hour per credit hour).
    public static TimeOnly LectureEnd(TimeOnly start, byte creditHours) => start.AddHours(creditHours);

    public static TimeOnly GroupEnd(TimeOnly start) => start.AddHours(GroupMeetingHours);

    // Levels up to and including the given level (compare with Contains, never <=).
    public static AcademicLevel[] LevelsUpTo(AcademicLevel level)
        => Enum.GetValues<AcademicLevel>().Where(l => l <= level).ToArray();

    public static readonly AcademicLevel[] GeneralDivisionLevels = { AcademicLevel.Freshman, AcademicLevel.Sophomore };

    // Level conflict rule (9r, 9s): two courses of the same level can have the same student only when
    // one of them is general (no department) or both are offered to at least one same department (rules 9.1).
    public static bool CanShareStudents(IReadOnlyCollection<int> departmentIds, IReadOnlyCollection<int> otherDepartmentIds)
        => departmentIds.Count == 0 || otherDepartmentIds.Count == 0 || departmentIds.Intersect(otherDepartmentIds).Any();

    // Cairo day of week → WeekDay (no Friday).
    public static WeekDay? ToWeekDay(DayOfWeek day) => day switch
    {
        DayOfWeek.Saturday => WeekDay.Sat,
        DayOfWeek.Sunday => WeekDay.Sun,
        DayOfWeek.Monday => WeekDay.Mon,
        DayOfWeek.Tuesday => WeekDay.Tue,
        DayOfWeek.Wednesday => WeekDay.Wed,
        DayOfWeek.Thursday => WeekDay.Thu,
        _ => null
    };

    // Attendance status (9f): AtRisk below College.AttendanceWarningPct, Warning up to 84,
    // Good from 85; null when no session is recorded.
    public static string? AttendanceStatus(int percent, int total, byte warningPct)
    {
        if (total == 0) return null;
        if (percent < warningPct) return "AtRisk";
        if (percent < GoodAttendancePercent) return "Warning";
        return "Good";
    }

    public static string TermLabel(string academicYear, TermName termName)
        => $"{academicYear} · {termName} Term";
}
