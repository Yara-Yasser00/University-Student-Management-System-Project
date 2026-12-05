using USMS.Data.Enums;

namespace USMS.API.Services.Shared;

// The five mark limits of one course; 0 means the course does not use the component.
public sealed record MarkLimits(decimal Attendance, decimal Practical, decimal Midterm, decimal Oral, decimal Final)
{
    public decimal this[GradeComponent component] => component switch
    {
        GradeComponent.Attendance => Attendance,
        GradeComponent.Practical => Practical,
        GradeComponent.Midterm => Midterm,
        GradeComponent.Oral => Oral,
        _ => Final
    };

    public bool Uses(GradeComponent component) => this[component] > 0;
}

// The five stored marks of one enrollment (null = not entered).
public sealed record MarkValues(decimal? Attendance, decimal? Practical, decimal? Midterm, decimal? Oral, decimal? Final)
{
    public decimal? this[GradeComponent component] => component switch
    {
        GradeComponent.Attendance => Attendance,
        GradeComponent.Practical => Practical,
        GradeComponent.Midterm => Midterm,
        GradeComponent.Oral => Oral,
        _ => Final
    };
}

// Marks of one enrollment read against the limits of its course (rules 14 "Mark distribution", "FCAI bylaw"):
// - only the components the course uses count (an unused one is never missing and never added);
// - a deprived student's Final is 0 and is never missing;
// - the result is known only when every used component is entered.
public sealed class MarkSheet
{
    public static readonly GradeComponent[] Components = Enum.GetValues<GradeComponent>();

    public MarkLimits Limits { get; }
    public MarkValues Stored { get; }
    public bool Deprived { get; }

    public MarkSheet(MarkLimits limits, MarkValues stored, bool deprived)
    {
        Limits = limits;
        Stored = stored;
        Deprived = deprived;
    }

    public static MarkSheet For(string courseName, ActivityType activityType, MarkValues stored, bool deprived)
        => new(AcademicRules.GetMarkLimits(courseName, activityType), stored, deprived);

    // The mark as it counts: null for an unused component, 0 for the Final of a deprived student.
    public decimal? Effective(GradeComponent component)
    {
        if (!Limits.Uses(component)) return null;
        if (component == GradeComponent.Final && Deprived) return 0m;
        return Stored[component];
    }

    // Used components still empty (a deprived student's Final is not counted).
    public int MissingCount(bool exceptFinal = false)
        => Components.Count(c => Limits.Uses(c) && Effective(c) is null && !(exceptFinal && c == GradeComponent.Final));

    public bool IsComplete => MissingCount() == 0;

    // Sum of the used components (empty ones count as 0).
    public decimal Total => Components.Sum(c => Effective(c) ?? 0m);

    public bool Passed => AcademicRules.IsPassed(Total, Deprived);

    // The result is known when every used component is entered, or at once for a deprived
    // student (always failed, even with empty marks).
    public bool ResultKnown => Deprived || IsComplete;

    // Null while the result is not known; false for a deprived student.
    public bool? PassedIfComplete => ResultKnown ? Passed : null;
}
