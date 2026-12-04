using Microsoft.EntityFrameworkCore;
using USMS.Data;
using USMS.Data.Entities;
using USMS.Data.Enums;

namespace USMS.API.Services.Shared;

// Exam deprivation, computed when read (rules 14 "FCAI bylaw"):
// an enrollment is deprived when its Absent records exceed (100 - College.ExamDeprivationPct)%
// of all class sessions of the term for the student: the lecture sessions of the offering plus
// the sessions of the student's own group. Late is not an absence. The student's college gives the percent.
public class DeprivationService
{
    private readonly UsmsDbContext _db;

    public DeprivationService(UsmsDbContext db) => _db = db;

    public Task<HashSet<int>> DeprivedAsync(IReadOnlyCollection<int> enrollmentIds)
        => DeprivedAsync(_db.Enrollments.Where(e => enrollmentIds.Contains(e.EnrollmentID)));

    // IDs of the deprived enrollments among the given ones.
    public async Task<HashSet<int>> DeprivedAsync(IQueryable<Enrollment> enrollments)
    {
        var withAbsences = await enrollments.AsNoTracking()
            .Select(e => new
            {
                e.EnrollmentID, e.OfferingID, e.GroupID,
                e.Student.College.ExamDeprivationPct,
                Absent = e.Attendances.Count(a => a.Status == AttendanceStatus.Absent)
            })
            .Where(e => e.Absent > 0)
            .ToListAsync();
        if (withAbsences.Count == 0) return new HashSet<int>();

        var offeringIds = withAbsences.Select(e => e.OfferingID).Distinct().ToList();
        var sessions = await _db.ClassSessions.AsNoTracking()
            .Where(s => offeringIds.Contains(s.OfferingID))
            .GroupBy(s => new { s.OfferingID, s.GroupID })
            .Select(g => new { g.Key.OfferingID, g.Key.GroupID, Count = g.Count() })
            .ToListAsync();
        var counts = sessions.ToDictionary(s => (s.OfferingID, s.GroupID), s => s.Count);

        int Count(int offeringId, int? groupId) => counts.GetValueOrDefault((offeringId, groupId));

        return withAbsences
            .Where(e =>
            {
                var all = Count(e.OfferingID, null) + (e.GroupID is null ? 0 : Count(e.OfferingID, e.GroupID));
                return AcademicRules.IsDeprived(e.Absent, all, e.ExamDeprivationPct);
            })
            .Select(e => e.EnrollmentID)
            .ToHashSet();
    }
}
