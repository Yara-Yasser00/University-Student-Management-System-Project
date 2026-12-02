using Microsoft.EntityFrameworkCore;
using USMS.Data;
using USMS.Data.Enums;

namespace USMS.API.Services.Shared;

public class AttendanceTotals
{
    public int Present { get; set; }
    public int Late { get; set; }
    public int Absent { get; set; }
    public int Attended => Present + Late;          // Late counts as attended
    public int Total => Present + Late + Absent;    // recorded sessions only
    public int Percent => AcademicRules.RoundPercent(Attended, Total);

    public void Add(AttendanceStatus status)
    {
        switch (status)
        {
            case AttendanceStatus.Present: Present++; break;
            case AttendanceStatus.Late: Late++; break;
            default: Absent++; break;
        }
    }
}

// Attendance numbers shared by every role (9f, 9j, rules 14):
// only recorded sessions count; percent = attended / recorded, rounded half up;
// the overall percent of a term is all attended / all recorded (not an average of courses).
public class AttendanceService
{
    private readonly UsmsDbContext _db;

    public AttendanceService(UsmsDbContext db) => _db = db;

    // Totals per enrollment.
    public async Task<Dictionary<int, AttendanceTotals>> ByEnrollmentAsync(IReadOnlyCollection<int> enrollmentIds)
    {
        var rows = await _db.Attendances.AsNoTracking()
            .Where(a => enrollmentIds.Contains(a.EnrollmentID))
            .Select(a => new { a.EnrollmentID, a.Status })
            .ToListAsync();

        var result = enrollmentIds.Distinct().ToDictionary(id => id, _ => new AttendanceTotals());
        foreach (var r in rows) result[r.EnrollmentID].Add(r.Status);
        return result;
    }

    // Overall totals per student over the enrollments of one term.
    public async Task<Dictionary<int, AttendanceTotals>> TermTotalsByStudentAsync(IReadOnlyCollection<int> studentIds, int termId)
    {
        var rows = await _db.Attendances.AsNoTracking()
            .Where(a => studentIds.Contains(a.Enrollment.StudentID) && a.Enrollment.Offering.TermID == termId)
            .Select(a => new { a.Enrollment.StudentID, a.Status })
            .ToListAsync();

        var result = studentIds.Distinct().ToDictionary(id => id, _ => new AttendanceTotals());
        foreach (var r in rows) result[r.StudentID].Add(r.Status);
        return result;
    }
}
