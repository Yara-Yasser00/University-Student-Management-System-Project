using USMS.Data.Enums;

namespace USMS.API.Services.Shared;

// "General Division + departments = total students" (9o, 9t, statistics).
// General Division = students with no department (Freshman and Sophomore, rules 9.1).
// A department row counts its Junior and Senior students. Every active department is listed,
// plus any inactive department that still has Junior or Senior students, so the rows always
// add up to the number of students.
public static class StudentsByDepartment
{
    public record DepartmentRef(int DepartmentID, string Code, string Name, EntityStatus Status);
    public record StudentRef(AcademicLevel Level, int? DepartmentID);
    public record Row(int DepartmentID, string Name, int Count);

    private static bool IsDepartmentLevel(AcademicLevel level)
        => level is AcademicLevel.Junior or AcademicLevel.Senior;

    public static int GeneralDivisionCount(IEnumerable<StudentRef> students)
        => students.Count(s => s.DepartmentID == null);

    // Rows ordered by department code.
    public static List<Row> Rows(IEnumerable<DepartmentRef> departments, IEnumerable<StudentRef> students)
    {
        var counts = students
            .Where(s => s.DepartmentID != null && IsDepartmentLevel(s.Level))
            .GroupBy(s => s.DepartmentID!.Value)
            .ToDictionary(g => g.Key, g => g.Count());

        return departments
            .Where(d => d.Status == EntityStatus.Active || counts.GetValueOrDefault(d.DepartmentID) > 0)
            .OrderBy(d => d.Code)
            .Select(d => new Row(d.DepartmentID, d.Name, counts.GetValueOrDefault(d.DepartmentID)))
            .ToList();
    }
}
