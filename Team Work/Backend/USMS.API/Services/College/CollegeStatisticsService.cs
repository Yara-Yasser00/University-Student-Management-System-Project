using Microsoft.EntityFrameworkCore;
using USMS.API.Dtos.Colleges;
using USMS.API.Infrastructure;
using USMS.API.Services.Shared;
using USMS.Data;
using USMS.Data.Enums;

namespace USMS.API.Services.Colleges;

// GET /api/college/statistics?termID= (9s, Q26, Q27).
// A course result = an enrollment with all five marks, in an offering whose results are Approved
// or Published (the same basis as the dashboard success rate). Passed = total 60 or more.
// Grouped by the student's current level and department; the General Division (no department)
// first, then the departments by the shared StudentsByDepartment rule, so byDivision and byLevel
// have the same total.
public class CollegeStatisticsService
{
    private static readonly ResultStatus[] AssessedStatuses = { ResultStatus.Approved, ResultStatus.Published };
    private const int TopFailureCount = 10;

    private readonly UsmsDbContext _db;
    private readonly ICurrentUser _user;

    public CollegeStatisticsService(UsmsDbContext db, ICurrentUser user)
    {
        _db = db;
        _user = user;
    }

    public async Task<StatisticsDto> GetAsync(int? termId)
    {
        var code = _user.RequiredCollegeCode;

        // No termID: the latest term with at least one published result of this college.
        var term = termId is not null
            ? await _db.AcademicTerms.AsNoTracking().FirstOrDefaultAsync(t => t.TermID == termId)
            : await _db.AcademicTerms.AsNoTracking()
                .Where(t => t.CourseOfferings.Any(o => o.Course.CollegeCode == code && o.ResultStatus == ResultStatus.Published))
                .OrderByDescending(t => t.StartDate)
                .FirstOrDefaultAsync();
        if (term is null) throw ApiException.NotFound("No term with published results.");

        var results = await _db.Enrollments.AsNoTracking()
            .Where(e => e.Offering.TermID == term.TermID && e.Offering.Course.CollegeCode == code
                        && AssessedStatuses.Contains(e.Offering.ResultStatus)
                        && e.AttendanceMark != null && e.PracticalMark != null && e.MidtermMark != null
                        && e.OralMark != null && e.FinalMark != null)
            .Select(e => new
            {
                e.Student.Level, e.Student.DepartmentID, e.Offering.CourseID, e.Offering.Course.Code, e.Offering.Course.Name,
                CourseLevel = e.Offering.Course.Level,
                Total = e.AttendanceMark!.Value + e.PracticalMark!.Value + e.MidtermMark!.Value + e.OralMark!.Value + e.FinalMark!.Value
            })
            .ToListAsync();
        var rows = results.Select(r => new { r.Level, r.DepartmentID, r.CourseID, r.Code, r.Name, r.CourseLevel, Passed = r.Total >= AcademicRules.PassMark }).ToList();

        var departments = await _db.Departments.AsNoTracking()
            .Where(d => d.CollegeCode == code)
            .Select(d => new StudentsByDepartment.DepartmentRef(d.DepartmentID, d.Code, d.Name, d.Status))
            .ToListAsync();
        var refs = rows.Select(r => new StudentsByDepartment.StudentRef(r.Level, r.DepartmentID)).ToList();

        DivisionStatDto Division(int? id, string? name, IEnumerable<bool> passed)
        {
            var list = passed.ToList();
            var p = list.Count(x => x);
            return new DivisionStatDto
            {
                DepartmentID = id, DepartmentName = name, Assessed = list.Count, Passed = p, Failed = list.Count - p,
                SuccessRate = AcademicRules.RoundPercent(p, list.Count)
            };
        }

        var byDivision = new List<DivisionStatDto>
        {
            Division(null, null, rows.Where(r => r.DepartmentID == null).Select(r => r.Passed))
        };
        byDivision.AddRange(StudentsByDepartment.Rows(departments, refs).Select(d => Division(d.DepartmentID, d.Name,
            rows.Where(r => r.DepartmentID == d.DepartmentID && r.Level is AcademicLevel.Junior or AcademicLevel.Senior)
                .Select(r => r.Passed))));

        var byLevel = Enum.GetValues<AcademicLevel>().Select(l =>
        {
            var list = rows.Where(r => r.Level == l).ToList();
            var p = list.Count(r => r.Passed);
            return new LevelStatDto
            {
                Level = l, Assessed = list.Count, Passed = p, Failed = list.Count - p,
                SuccessRate = AcademicRules.RoundPercent(p, list.Count)
            };
        }).ToList();

        // Highest failure rates of the term (only courses with at least one failed result), up to ten.
        var topFailure = rows.GroupBy(r => new { r.CourseID, r.Code, r.Name, r.CourseLevel })
            .Select(g => new FailureCourseDto
            {
                CourseID = g.Key.CourseID, CourseCode = g.Key.Code, CourseName = g.Key.Name, Level = g.Key.CourseLevel,
                FailureRate = AcademicRules.RoundPercent(g.Count(r => !r.Passed), g.Count())
            })
            .Where(c => c.FailureRate > 0)
            .OrderByDescending(c => c.FailureRate).ThenBy(c => c.CourseCode)
            .Take(TopFailureCount)
            .ToList();

        return new StatisticsDto
        {
            Term = new StatisticsTermDto { TermID = term.TermID, AcademicYear = term.AcademicYear, TermName = term.TermName },
            AssessedTotal = rows.Count,
            ByDivision = byDivision,
            ByLevel = byLevel,
            TopFailureCourses = topFailure
        };
    }
}
