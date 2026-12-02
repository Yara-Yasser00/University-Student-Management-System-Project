using Microsoft.EntityFrameworkCore;
using USMS.API.Dtos.Colleges;
using USMS.API.Dtos.Students;
using USMS.API.Infrastructure;
using USMS.API.Services.Shared;
using USMS.Data;
using USMS.Data.Enums;

// Namespace "Colleges" (plural), the same pattern as the Student and Instructor code.
namespace USMS.API.Services.Colleges;

// GET /api/college/dashboard (9o) and the College Admin lookups (9p, 9s, Q43).
// The college always comes from the token.
public class CollegeDashboardService
{
    private static readonly ResultStatus[] AssessedStatuses = { ResultStatus.Approved, ResultStatus.Published };

    private readonly UsmsDbContext _db;
    private readonly ICurrentUser _user;
    private readonly TermService _terms;
    private readonly RegistrationPeriodService _periods;
    private readonly ExamConflictService _examConflicts;

    public CollegeDashboardService(UsmsDbContext db, ICurrentUser user, TermService terms,
        RegistrationPeriodService periods, ExamConflictService examConflicts)
    {
        _db = db;
        _user = user;
        _terms = terms;
        _periods = periods;
        _examConflicts = examConflicts;
    }

    public async Task<CollegeDashboardDto> GetAsync()
    {
        var code = _user.RequiredCollegeCode;
        var adminId = _user.PersonID;
        var term = await _terms.GetCurrentAsync();

        var college = await _db.Colleges.AsNoTracking()
            .Where(c => c.CollegeCode == code)
            .Select(c => new
            {
                c.CollegeCode, c.NameEn, DeanName = c.DeanStaff != null ? c.DeanStaff.NameEn : null,
                c.SophomoreCredits, c.JuniorCredits, c.SeniorCredits
            })
            .FirstAsync();
        var adminName = await _db.CollegeAdmins.AsNoTracking()
            .Where(a => a.PersonID == adminId).Select(a => a.NameEn).FirstAsync();

        var state = await _periods.GetAsync(code, term.TermID);

        var students = await _db.Students.AsNoTracking()
            .Where(s => s.CollegeCode == code)
            .Select(s => new { s.Level, s.DepartmentID })
            .ToListAsync();
        var departments = await _db.Departments.AsNoTracking()
            .Where(d => d.CollegeCode == code && d.Status == EntityStatus.Active)
            .OrderBy(d => d.Code)
            .Select(d => new { d.DepartmentID, d.Name })
            .ToListAsync();

        var metrics = new CollegeMetricsDto
        {
            Students = students.Count,
            Instructors = await _db.StaffMembers.CountAsync(s => s.Department.CollegeCode == code
                                                                 && s.StaffType == StaffType.Instructor
                                                                 && s.Status == EntityStatus.Active),
            Courses = await _db.Courses.CountAsync(c => c.CollegeCode == code && c.Status == EntityStatus.Active),
            OfferedCourses = await _db.CourseOfferings.CountAsync(o => o.TermID == term.TermID && o.Course.CollegeCode == code),
            Departments = departments.Count
        };

        var minCredits = new Dictionary<AcademicLevel, int>
        {
            [AcademicLevel.Freshman] = 0,
            [AcademicLevel.Sophomore] = college.SophomoreCredits,
            [AcademicLevel.Junior] = college.JuniorCredits,
            [AcademicLevel.Senior] = college.SeniorCredits
        };

        // General Division first (students with no department), then each active department
        // counting Junior and Senior only.
        var byDepartment = new List<DepartmentCountDto>
        {
            new() { DepartmentID = null, DepartmentName = null, Count = students.Count(s => s.DepartmentID == null) }
        };
        byDepartment.AddRange(departments.Select(d => new DepartmentCountDto
        {
            DepartmentID = d.DepartmentID,
            DepartmentName = d.Name,
            Count = students.Count(s => s.DepartmentID == d.DepartmentID
                                        && s.Level is AcademicLevel.Junior or AcademicLevel.Senior)
        }));

        // Needs attention (types with a count of zero are still sent).
        var awaiting = await _db.CourseOfferings.CountAsync(o => o.TermID == term.TermID
                                                                 && o.Course.CollegeCode == code
                                                                 && o.ResultStatus == ResultStatus.Submitted);
        var examConflicts = (await _examConflicts.GetAsync(code, term.TermID, ExamType.Midterm)).Count
                            + (await _examConflicts.GetAsync(code, term.TermID, ExamType.Final)).Count;
        var publishedLevels = await _db.SchedulePublications.AsNoTracking()
            .Where(p => p.CollegeCode == code && p.TermID == term.TermID && p.Status == PublicationStatus.Published)
            .Select(p => p.Level)
            .ToListAsync();
        var unpublishedLevels = Enum.GetValues<AcademicLevel>().Count(l => !publishedLevels.Contains(l));

        return new CollegeDashboardDto
        {
            College = new DashboardCollegeDto { CollegeCode = college.CollegeCode, NameEn = college.NameEn, DeanName = college.DeanName },
            Admin = new AdminNameDto { NameEn = adminName },
            Term = new TermLabelDto { AcademicYear = term.AcademicYear, TermName = term.TermName },
            Registration = new DashboardRegistrationDto
            {
                Status = state.Status,
                ManualOverride = state.ManualOverride,
                // null when Closed or when the period is overridden by hand.
                DaysUntilChange = state.Status == "Closed" || state.ManualOverride != ManualOverride.None ? null : state.DaysUntilChange
            },
            Metrics = metrics,
            StudentsByLevel = Enum.GetValues<AcademicLevel>().Select(l => new LevelCountDto
            {
                Level = l, Count = students.Count(s => s.Level == l), MinCredits = minCredits[l]
            }).ToList(),
            StudentsByDepartment = byDepartment,
            NeedsAttention = new List<NeedsAttentionDto>
            {
                new() { Type = "ResultsAwaitingApproval", Count = awaiting, Message = "Course results waiting for approval" },
                new() { Type = "ExamConflicts", Count = examConflicts, Message = "Exam timetable conflicts" },
                new() { Type = "RegistrationStatus", Count = null, Message = "" },
                new() { Type = "SchedulesUnpublished", Count = unpublishedLevels, Message = "Level schedules not published" }
            },
            SuccessRate = await SuccessRateAsync(code, term.TermID)
        };
    }

    // Offerings of the term with results Approved or Published; every enrollment with all five
    // marks entered counts; passed = total 60 or more (9o, Q25).
    private async Task<SuccessRateDto?> SuccessRateAsync(string code, int termId)
    {
        var rows = await _db.Enrollments.AsNoTracking()
            .Where(e => e.Offering.TermID == termId && e.Offering.Course.CollegeCode == code
                        && AssessedStatuses.Contains(e.Offering.ResultStatus))
            .Select(e => new
            {
                e.OfferingID, e.AttendanceMark, e.PracticalMark, e.MidtermMark, e.OralMark, e.FinalMark
            })
            .ToListAsync();
        var courseCount = await _db.CourseOfferings.CountAsync(o => o.TermID == termId && o.Course.CollegeCode == code
                                                                    && AssessedStatuses.Contains(o.ResultStatus));
        if (courseCount == 0) return null;

        var assessed = rows.Where(r => r.AttendanceMark != null && r.PracticalMark != null && r.MidtermMark != null
                                       && r.OralMark != null && r.FinalMark != null)
            .Select(r => r.AttendanceMark!.Value + r.PracticalMark!.Value + r.MidtermMark!.Value + r.OralMark!.Value + r.FinalMark!.Value)
            .ToList();
        var passed = assessed.Count(t => t >= AcademicRules.PassMark);
        var failed = assessed.Count - passed;

        return new SuccessRateDto
        {
            Percent = AcademicRules.RoundPercent(passed, passed + failed),
            Passed = passed,
            Failed = failed,
            CourseCount = courseCount
        };
    }

    // ---------- Lookups ----------

    // Active Instructors of the college (advisor, department head, committee head lists).
    public Task<List<InstructorLookupDto>> InstructorsAsync()
    {
        var code = _user.RequiredCollegeCode;
        return _db.StaffMembers.AsNoTracking()
            .Where(s => s.Department.CollegeCode == code && s.StaffType == StaffType.Instructor && s.Status == EntityStatus.Active)
            .OrderBy(s => s.NameEn)
            .Select(s => new InstructorLookupDto
            {
                StaffID = s.PersonID, LoginID = s.UserAccount!.LoginID, NameEn = s.NameEn,
                DepartmentID = s.DepartmentID, DepartmentName = s.Department.Name
            })
            .ToListAsync();
    }

    public Task<List<TeachingAssistantLookupDto>> TeachingAssistantsAsync()
    {
        var code = _user.RequiredCollegeCode;
        return _db.StaffMembers.AsNoTracking()
            .Where(s => s.Department.CollegeCode == code && s.StaffType == StaffType.TeachingAssistant && s.Status == EntityStatus.Active)
            .OrderBy(s => s.NameEn)
            .Select(s => new TeachingAssistantLookupDto { StaffID = s.PersonID, NameEn = s.NameEn, DepartmentID = s.DepartmentID })
            .ToListAsync();
    }

    // Offerings of the current term.
    public async Task<List<OfferingLookupDto>> OfferingsAsync()
    {
        var code = _user.RequiredCollegeCode;
        var term = await _terms.GetCurrentAsync();
        return await _db.CourseOfferings.AsNoTracking()
            .Where(o => o.TermID == term.TermID && o.Course.CollegeCode == code)
            .OrderBy(o => o.Course.Code)
            .Select(o => new OfferingLookupDto
            {
                OfferingID = o.OfferingID, CourseCode = o.Course.Code, CourseName = o.Course.Name, Level = o.Course.Level
            })
            .ToListAsync();
    }

    // Every course of the college, active and inactive, sorted by code (Q43).
    public Task<List<CourseLookupDto>> CoursesAsync()
    {
        var code = _user.RequiredCollegeCode;
        return _db.Courses.AsNoTracking()
            .Where(c => c.CollegeCode == code)
            .OrderBy(c => c.Code)
            .Select(c => new CourseLookupDto { CourseID = c.CourseID, Code = c.Code, Name = c.Name, Level = c.Level, Status = c.Status })
            .ToListAsync();
    }
}
