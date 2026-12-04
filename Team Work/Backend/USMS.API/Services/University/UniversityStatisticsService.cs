using Microsoft.EntityFrameworkCore;
using USMS.API.Dtos.Universities;
using USMS.API.Infrastructure;
using USMS.API.Services.Shared;
using USMS.Data;
using USMS.Data.Enums;

namespace USMS.API.Services.Universities;

// GET /api/university/statistics?termID= (9u, Q26, Q27). The same basis as the college statistics:
// a course result = an enrollment with all the marks its course uses in an offering whose results are
// Approved or Published; passed = total 50 or more and not deprived (rules 14 "FCAI bylaw"). students in byCollege and byLevel = the students now.
public class UniversityStatisticsService
{
    private const int TopFailureCount = 10;

    private readonly UsmsDbContext _db;
    private readonly MarkSheetService _sheets;

    public UniversityStatisticsService(UsmsDbContext db, MarkSheetService sheets)
    {
        _db = db;
        _sheets = sheets;
    }

    public async Task<UniversityStatisticsDto> GetAsync(int? termId)
    {
        // No termID: the latest term with at least one published result.
        var term = termId is not null
            ? await _db.AcademicTerms.AsNoTracking().FirstOrDefaultAsync(t => t.TermID == termId)
            : await _db.AcademicTerms.AsNoTracking()
                .Where(t => t.CourseOfferings.Any(o => o.ResultStatus == ResultStatus.Published))
                .OrderByDescending(t => t.StartDate)
                .FirstOrDefaultAsync();
        if (term is null) throw ApiException.NotFound("No term with published results.");

        var statuses = SuccessRateService.AssessedStatuses;
        var enrollments = _db.Enrollments
            .Where(e => e.Offering.TermID == term.TermID && statuses.Contains(e.Offering.ResultStatus));
        var sheets = await _sheets.ByEnrollmentAsync(enrollments);
        var results = await enrollments.AsNoTracking()
            .Select(e => new
            {
                e.EnrollmentID, e.Offering.Course.CollegeCode, e.Student.Level, e.Offering.CourseID, e.Offering.Course.Code,
                e.Offering.Course.Name
            })
            .ToListAsync();
        var rows = results.Where(r => sheets[r.EnrollmentID].IsComplete)
            .Select(r => new { r.CollegeCode, r.Level, r.CourseID, r.Code, r.Name, sheets[r.EnrollmentID].Passed })
            .ToList();

        var colleges = await _db.Colleges.AsNoTracking()
            .OrderBy(c => c.CollegeCode)
            .Select(c => new { c.CollegeCode, c.NameEn, Students = c.Students.Count() })
            .ToListAsync();
        var studentsByLevel = await _db.Students.AsNoTracking()
            .GroupBy(s => s.Level)
            .Select(g => new { g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.Key, x => x.Count);

        var passedTotal = rows.Count(r => r.Passed);

        return new UniversityStatisticsDto
        {
            Term = new UniversityStatsTermDto { TermID = term.TermID, AcademicYear = term.AcademicYear, TermName = term.TermName },
            Totals = new StatsTotalsDto
            {
                Assessed = rows.Count, Passed = passedTotal, Failed = rows.Count - passedTotal,
                SuccessRate = AcademicRules.RoundPercent(passedTotal, rows.Count)
            },
            ByCollege = colleges.Select(c =>
            {
                var mine = rows.Where(r => r.CollegeCode == c.CollegeCode).ToList();
                var p = mine.Count(r => r.Passed);
                return new CollegeStatDto
                {
                    CollegeCode = c.CollegeCode, CollegeNameEn = c.NameEn, Students = c.Students,
                    Assessed = mine.Count, Passed = p, Failed = mine.Count - p,
                    SuccessRate = AcademicRules.RoundPercent(p, mine.Count)
                };
            }).ToList(),
            ByLevel = Enum.GetValues<AcademicLevel>().Select(l =>
            {
                var mine = rows.Where(r => r.Level == l).ToList();
                return new LevelStudentsRateDto
                {
                    Level = l, Students = studentsByLevel.GetValueOrDefault(l),
                    SuccessRate = AcademicRules.RoundPercent(mine.Count(r => r.Passed), mine.Count)
                };
            }).ToList(),
            // Highest failure rates of the whole university (only courses with a failed result), up to ten.
            TopFailureCourses = rows.GroupBy(r => new { r.CollegeCode, r.CourseID, r.Code, r.Name })
                .Select(g => new UniversityFailureCourseDto
                {
                    CollegeCode = g.Key.CollegeCode,
                    CollegeNameEn = colleges.First(c => c.CollegeCode == g.Key.CollegeCode).NameEn,
                    CourseCode = g.Key.Code, CourseName = g.Key.Name,
                    FailureRate = AcademicRules.RoundPercent(g.Count(r => !r.Passed), g.Count())
                })
                .Where(c => c.FailureRate > 0)
                .OrderByDescending(c => c.FailureRate).ThenBy(c => c.CollegeCode).ThenBy(c => c.CourseCode)
                .Take(TopFailureCount)
                .ToList()
        };
    }
}
