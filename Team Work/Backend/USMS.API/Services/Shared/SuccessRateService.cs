using Microsoft.EntityFrameworkCore;
using USMS.Data;
using USMS.Data.Enums;

namespace USMS.API.Services.Shared;

public class SuccessRate
{
    public int Passed { get; init; }
    public int Failed { get; init; }
    public int CourseCount { get; init; }
    public int Assessed => Passed + Failed;
    public int Percent => AcademicRules.RoundPercent(Passed, Assessed);
}

// Success rate of course results (9o, 9t, Q25, Q26): over the offerings whose results are
// Approved or Published, every enrollment with all the marks its course uses counts;
// passed = total 50 or more and not deprived (rules 14 "FCAI bylaw").
// Used by the College Admin dashboard and every University Admin page.
public class SuccessRateService
{
    public static readonly ResultStatus[] AssessedStatuses = { ResultStatus.Approved, ResultStatus.Published };

    private readonly UsmsDbContext _db;
    private readonly MarkSheetService _sheets;

    public SuccessRateService(UsmsDbContext db, MarkSheetService sheets)
    {
        _db = db;
        _sheets = sheets;
    }

    // Per college for one term (colleges with no assessed offering are not in the dictionary).
    public async Task<Dictionary<string, SuccessRate>> ForTermAsync(int termId, string? collegeCode = null)
    {
        var offerings = _db.CourseOfferings.AsNoTracking()
            .Where(o => o.TermID == termId && AssessedStatuses.Contains(o.ResultStatus));
        if (collegeCode is not null) offerings = offerings.Where(o => o.Course.CollegeCode == collegeCode);

        var courseCounts = await offerings
            .GroupBy(o => o.Course.CollegeCode)
            .Select(g => new { College = g.Key, Count = g.Count() })
            .ToListAsync();

        var enrollments = offerings.SelectMany(o => o.Enrollments);
        var sheets = await _sheets.ByEnrollmentAsync(enrollments);
        var totals = (await enrollments
            .Select(e => new { e.EnrollmentID, College = e.Offering.Course.CollegeCode })
            .ToListAsync())
            .Where(e => sheets[e.EnrollmentID].IsComplete)
            .Select(e => new { e.College, sheets[e.EnrollmentID].Passed })
            .ToList();

        return courseCounts.ToDictionary(c => c.College, c =>
        {
            var mine = totals.Where(t => t.College == c.College).ToList();
            var passed = mine.Count(t => t.Passed);
            return new SuccessRate { Passed = passed, Failed = mine.Count - passed, CourseCount = c.Count };
        });
    }

    // The latest term with at least one Published result of the college (null when none).
    public Task<int?> LastPublishedTermIdAsync(string collegeCode)
        => _db.AcademicTerms.AsNoTracking()
            .Where(t => t.CourseOfferings.Any(o => o.Course.CollegeCode == collegeCode && o.ResultStatus == ResultStatus.Published))
            .OrderByDescending(t => t.StartDate)
            .Select(t => (int?)t.TermID)
            .FirstOrDefaultAsync();
}
