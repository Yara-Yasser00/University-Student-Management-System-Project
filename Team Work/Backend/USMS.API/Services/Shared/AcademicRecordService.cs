using Microsoft.EntityFrameworkCore;
using USMS.Data;
using USMS.Data.Enums;

namespace USMS.API.Services.Shared;

// One graded course attempt (one Enrollment of a published offering).
public class CourseResult
{
    public int EnrollmentID { get; init; }
    public int OfferingID { get; init; }
    public int CourseID { get; init; }
    public string CourseCode { get; init; } = null!;
    public string CourseName { get; init; } = null!;
    public byte CreditHours { get; init; }
    public decimal TotalScore { get; init; }
    public string Letter { get; init; } = null!;
    public bool Deprived { get; init; }

    // Total 50 or more and not deprived (bylaw article 15).
    public bool Passed { get; init; }
}

// One term of a student's record.
public class TermRecord
{
    public int TermID { get; init; }
    public string AcademicYear { get; init; } = null!;
    public TermName TermName { get; init; }
    public DateOnly StartDate { get; init; }
    public bool IsCurrent { get; init; }

    // True only when every course of the student in this term is Published.
    public bool Published { get; init; }

    // Empty when the term is not published (no mark of an unpublished course is ever exposed).
    public List<CourseResult> Courses { get; init; } = new();

    // Null when the term is not published.
    public int? RegisteredHours { get; init; }
    public int? EarnedHours { get; init; }
    public decimal? SemesterGPA { get; init; }
    public decimal? CumulativeGPA { get; init; }
}

public class StudentAcademicRecord
{
    public int StudentID { get; init; }

    // Every term in which the student has an enrollment, oldest first.
    public List<TermRecord> Terms { get; init; } = new();

    // Published terms only (transcript rule, 9h).
    public IEnumerable<TermRecord> PublishedTerms => Terms.Where(t => t.Published);

    // Cumulative GPA after the last published term; null when there is none (or no graded hours).
    public decimal? CumulativeGPA => PublishedTerms.LastOrDefault()?.CumulativeGPA;

    // Earned hours over published terms: passed courses with credit hours above 0.
    public int TotalEarnedHours => PublishedTerms.Sum(t => t.EarnedHours ?? 0);

    // Cumulative GPA now minus the value before the last published term (9c); null without an earlier term.
    public decimal? GpaChange
    {
        get
        {
            var published = PublishedTerms.ToList();
            if (published.Count < 2) return null;
            var now = published[^1].CumulativeGPA;
            var before = published[^2].CumulativeGPA;
            return now is null || before is null ? null : AcademicRules.RoundGpa(now.Value - before.Value);
        }
    }

    // Course IDs passed in a published term.
    public HashSet<int> PassedCourseIDs
        => PublishedTerms.SelectMany(t => t.Courses).Where(c => c.Passed).Select(c => c.CourseID).ToHashSet();

    // Number of failed published attempts of a course (9d timesFailed).
    public int TimesFailed(int courseId)
        => PublishedTerms.SelectMany(t => t.Courses).Count(c => c.CourseID == courseId && !c.Passed);
}

// GPA, letters, earned hours and published terms, computed in one place for every role
// (9c, 9g, 9h; rules 14 "Retaken courses").
// - Total = sum of the marks the course uses; letter from GradeScale; 0-credit course = P / F, not in the GPA.
// - Pass = total 50 or more and not deprived; a deprived enrollment is F (0 grade points) whatever the total.
// - A term is published only when all of the student's courses in it are Published.
// - GPA is weighted by credit hours, counts every attempt (no replacement), two decimals.
// - Cumulative GPA and earned hours use published terms only.
public class AcademicRecordService
{
    private readonly UsmsDbContext _db;

    private readonly DeprivationService _deprivation;

    public AcademicRecordService(UsmsDbContext db, DeprivationService deprivation)
    {
        _db = db;
        _deprivation = deprivation;
    }

    public async Task<StudentAcademicRecord> GetAsync(int studentId)
        => (await GetManyAsync(new[] { studentId }))[studentId];

    public async Task<Dictionary<int, StudentAcademicRecord>> GetManyAsync(IReadOnlyCollection<int> studentIds)
    {
        var scale = await _db.GradeScales.AsNoTracking()
            .OrderByDescending(g => g.MinTotal)
            .Select(g => new { g.Letter, g.MinTotal, g.GradePoints })
            .ToListAsync();

        var rows = await _db.Enrollments.AsNoTracking()
            .Where(e => studentIds.Contains(e.StudentID))
            .Select(e => new
            {
                e.EnrollmentID, e.StudentID, e.OfferingID,
                e.Offering.CourseID, e.Offering.Course.Code, e.Offering.Course.Name, e.Offering.Course.CreditHours,
                e.Offering.Course.ActivityType,
                e.Offering.ResultStatus,
                e.Offering.TermID, e.Offering.Term.AcademicYear, e.Offering.Term.TermName,
                e.Offering.Term.StartDate, e.Offering.Term.IsCurrent,
                e.AttendanceMark, e.PracticalMark, e.MidtermMark, e.OralMark, e.FinalMark
            })
            .ToListAsync();
        var deprived = await _deprivation.DeprivedAsync(_db.Enrollments.Where(e => studentIds.Contains(e.StudentID)));

        var result = new Dictionary<int, StudentAcademicRecord>();
        foreach (var studentId in studentIds.Distinct())
        {
            var terms = new List<TermRecord>();
            decimal cumulativePoints = 0m;
            int cumulativeGradedHours = 0;

            foreach (var term in rows.Where(r => r.StudentID == studentId)
                         .GroupBy(r => r.TermID)
                         .OrderBy(g => g.First().StartDate))
            {
                var first = term.First();
                var published = term.All(r => r.ResultStatus == ResultStatus.Published);

                if (!published)
                {
                    terms.Add(new TermRecord
                    {
                        TermID = first.TermID, AcademicYear = first.AcademicYear, TermName = first.TermName,
                        StartDate = first.StartDate, IsCurrent = first.IsCurrent, Published = false
                    });
                    continue;
                }

                var courses = new List<CourseResult>();
                decimal termPoints = 0m;
                int termGradedHours = 0, registeredHours = 0, earnedHours = 0;

                foreach (var r in term.OrderBy(r => r.Code))
                {
                    var sheet = MarkSheet.For(r.Name, r.ActivityType,
                        new MarkValues(r.AttendanceMark, r.PracticalMark, r.MidtermMark, r.OralMark, r.FinalMark),
                        deprived.Contains(r.EnrollmentID));
                    var total = sheet.Total;
                    var passed = sheet.Passed;
                    string letter;

                    if (r.CreditHours == 0)
                    {
                        letter = passed ? "P" : "F";
                    }
                    else
                    {
                        var grade = sheet.Deprived ? scale.Last() : scale.FirstOrDefault(g => total >= g.MinTotal) ?? scale.Last();
                        letter = grade.Letter;
                        termPoints += grade.GradePoints * r.CreditHours;
                        termGradedHours += r.CreditHours;
                        if (passed) earnedHours += r.CreditHours;
                    }

                    registeredHours += r.CreditHours;
                    courses.Add(new CourseResult
                    {
                        EnrollmentID = r.EnrollmentID, OfferingID = r.OfferingID, CourseID = r.CourseID,
                        CourseCode = r.Code, CourseName = r.Name, CreditHours = r.CreditHours,
                        TotalScore = total, Letter = letter, Deprived = sheet.Deprived, Passed = passed
                    });
                }

                cumulativePoints += termPoints;
                cumulativeGradedHours += termGradedHours;

                terms.Add(new TermRecord
                {
                    TermID = first.TermID, AcademicYear = first.AcademicYear, TermName = first.TermName,
                    StartDate = first.StartDate, IsCurrent = first.IsCurrent, Published = true,
                    Courses = courses,
                    RegisteredHours = registeredHours,
                    EarnedHours = earnedHours,
                    SemesterGPA = termGradedHours == 0 ? null : AcademicRules.RoundGpa(termPoints / termGradedHours),
                    CumulativeGPA = cumulativeGradedHours == 0 ? null : AcademicRules.RoundGpa(cumulativePoints / cumulativeGradedHours)
                });
            }

            result[studentId] = new StudentAcademicRecord { StudentID = studentId, Terms = terms };
        }

        return result;
    }
}
