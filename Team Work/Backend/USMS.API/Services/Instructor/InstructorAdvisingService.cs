using Microsoft.EntityFrameworkCore;
using USMS.API.Dtos.Instructors;
using USMS.API.Dtos.Students;
using USMS.API.Infrastructure;
using USMS.API.Services.Shared;
using USMS.API.Services.Students;
using USMS.Data;
using USMS.Data.Enums;

namespace USMS.API.Services.Instructors;

// One advisee with the numbers the advising pages and the dashboard pulse use.
public class AdviseeSummary
{
    public int StudentID { get; init; }
    public string LoginID { get; init; } = null!;
    public string NameEn { get; init; } = null!;
    public AcademicLevel Level { get; init; }
    public string? DepartmentName { get; init; }
    public StudentAcademicRecord Record { get; init; } = null!;
    public AttendanceTotals Attendance { get; init; } = null!;
    public bool Registered { get; init; }

    // null when no session is recorded (9j).
    public int? AttendancePercent => Attendance.Total == 0 ? null : Attendance.Percent;
}

// Academic advising (9j) and the advisee numbers of the dashboard pulse (9i).
// An advisee is a student whose AdvisorStaffID is the signed-in instructor.
public class InstructorAdvisingService
{
    private readonly UsmsDbContext _db;
    private readonly InstructorContextService _instructors;
    private readonly TermService _terms;
    private readonly AcademicRecordService _records;
    private readonly AttendanceService _attendance;
    private readonly CreditLimitService _creditLimits;
    private readonly StudentContextService _students;
    private readonly StudentRegistrationService _registration;
    private readonly DeprivationService _deprivation;
    private readonly NotificationSender _notifications;

    public InstructorAdvisingService(UsmsDbContext db, InstructorContextService instructors, TermService terms,
        AcademicRecordService records, AttendanceService attendance, CreditLimitService creditLimits,
        StudentContextService students, StudentRegistrationService registration, DeprivationService deprivation,
        NotificationSender notifications)
    {
        _notifications = notifications;
        _deprivation = deprivation;
        _db = db;
        _instructors = instructors;
        _terms = terms;
        _records = records;
        _attendance = attendance;
        _creditLimits = creditLimits;
        _students = students;
        _registration = registration;
    }

    public async Task<List<AdviseeSummary>> GetSummariesAsync(int staffId, int termId)
    {
        var advisees = await _db.Students.AsNoTracking()
            .Where(s => s.AdvisorStaffID == staffId)
            .Select(s => new
            {
                s.PersonID, s.UserAccount!.LoginID, s.NameEn, s.Level,
                DepartmentName = s.Department != null ? s.Department.Name : null
            })
            .ToListAsync();

        var ids = advisees.Select(a => a.PersonID).ToList();
        var records = await _records.GetManyAsync(ids);
        var attendance = await _attendance.TermTotalsByStudentAsync(ids, termId);
        var registered = (await _db.RegistrationForms.AsNoTracking()
                .Where(f => ids.Contains(f.StudentID) && f.TermID == termId)
                .Select(f => f.StudentID)
                .ToListAsync())
            .ToHashSet();

        return advisees
            .OrderBy(a => a.Level).ThenBy(a => a.NameEn)
            .Select(a => new AdviseeSummary
            {
                StudentID = a.PersonID, LoginID = a.LoginID, NameEn = a.NameEn, Level = a.Level,
                DepartmentName = a.DepartmentName,
                Record = records[a.PersonID],
                Attendance = attendance[a.PersonID],
                Registered = registered.Contains(a.PersonID)
            })
            .ToList();
    }

    // ---------- GET /api/instructor/advisees ----------

    public async Task<AdviseesPageDto> GetListAsync()
    {
        var instructor = await _instructors.GetAsync();
        var term = await _terms.GetCurrentAsync();
        var advisees = await GetSummariesAsync(instructor.StaffID, term.TermID);

        return new AdviseesPageDto
        {
            Term = new TermLabelDto { AcademicYear = term.AcademicYear, TermName = term.TermName },
            RequiredHours = instructor.GraduationCredits,
            LevelCounts = Enum.GetValues<AcademicLevel>()
                .ToDictionary(l => l.ToString(), l => advisees.Count(a => a.Level == l)),
            Advisees = advisees.Select(a => new AdviseeRowDto
            {
                StudentID = a.StudentID,
                LoginID = a.LoginID,
                NameEn = a.NameEn,
                Level = a.Level,
                DepartmentName = a.DepartmentName,
                CumulativeGPA = a.Record.CumulativeGPA,
                EarnedHours = a.Record.TotalEarnedHours,
                AttendancePercent = a.AttendancePercent,
                AttendanceStatus = AcademicRules.AttendanceStatus(a.Attendance.Percent, a.Attendance.Total, instructor.AttendanceWarningPct),
                Registered = a.Registered
            }).ToList()
        };
    }

    // ---------- GET /api/instructor/advisees/{studentID} ----------

    public async Task<AdviseeRecordDto> GetRecordAsync(int studentId)
    {
        var instructor = await _instructors.GetAsync();
        var term = await _terms.GetCurrentAsync();
        var student = await GetAdviseeAsync(instructor.StaffID, studentId);
        var record = await _records.GetAsync(studentId);
        var limit = await _creditLimits.GetAsync(student.CollegeCode, record.CumulativeGPA);
        var enrollments = await _students.GetEnrollmentsAsync(studentId, term.TermID);
        var byEnrollment = await _attendance.ByEnrollmentAsync(enrollments.Select(e => e.EnrollmentID).ToList());
        var deprived = await _deprivation.DeprivedAsync(enrollments.Select(e => e.EnrollmentID).ToList());
        var overall = (await _attendance.TermTotalsByStudentAsync(new[] { studentId }, term.TermID))[studentId];
        var registered = await _db.RegistrationForms.AnyAsync(f => f.StudentID == studentId && f.TermID == term.TermID);
        var earned = record.TotalEarnedHours;

        return new AdviseeRecordDto
        {
            Term = new TermLabelDto { AcademicYear = term.AcademicYear, TermName = term.TermName },
            Student = new AdviseeStudentDto
            {
                StudentID = student.StudentID, LoginID = student.LoginID, NameEn = student.NameEn,
                Level = student.Level, DepartmentName = student.DepartmentName,
                CollegeNameEn = student.CollegeNameEn, AcademicStatus = student.AcademicStatus
            },
            Progress = new ProgressDto
            {
                EarnedHours = earned,
                RequiredHours = student.GraduationCredits,
                Percent = AcademicRules.RoundPercent(earned, student.GraduationCredits)
            },
            CumulativeGPA = record.CumulativeGPA,
            Registration = new AdviseeRegistrationDto
            {
                Registered = registered,
                TotalRegisteredHours = enrollments.Sum(e => e.CreditHours),
                AllowedHours = limit.Max
            },
            Attendance = new AttendanceSummaryDto
            {
                Percent = overall.Total == 0 ? null : overall.Percent,
                Status = AcademicRules.AttendanceStatus(overall.Percent, overall.Total, student.AttendanceWarningPct)
            },
            CurrentCourses = enrollments.Select(e =>
            {
                var totals = byEnrollment[e.EnrollmentID];
                return new AdviseeCourseDto
                {
                    CourseCode = e.CourseCode, CourseName = e.CourseName, CreditHours = e.CreditHours,
                    GroupType = e.GroupType, GroupNumber = e.GroupNumber,
                    AttendancePercent = totals.Total == 0 ? null : totals.Percent,
                    AttendanceStatus = AcademicRules.AttendanceStatus(totals.Percent, totals.Total, student.AttendanceWarningPct),
                    Deprived = deprived.Contains(e.EnrollmentID)
                };
            }).ToList(),
            PreviousTerms = record.PublishedTerms.Select(t => new PreviousTermDto
            {
                AcademicYear = t.AcademicYear,
                TermName = t.TermName,
                Courses = t.Courses.Select(c => new TranscriptCourseDto
                {
                    CourseCode = c.CourseCode, CourseName = c.CourseName, CreditHours = c.CreditHours, Letter = c.Letter,
                    Passed = c.Passed
                }).ToList(),
                SemesterGPA = t.SemesterGPA
            }).ToList()
        };
    }

    // ---------- GET /api/instructor/advisees/{studentID}/registration-form ----------
    // Same shape as the student's form (9d); "advisor" is the signed-in instructor.

    public async Task<RegistrationFormDto> GetFormAsync(int studentId)
    {
        var instructor = await _instructors.GetAsync();
        var student = await GetAdviseeAsync(instructor.StaffID, studentId);
        var email = await _db.UserAccounts.AsNoTracking()
            .Where(a => a.PersonID == instructor.StaffID).Select(a => a.Email).FirstAsync();
        return await _registration.BuildFormAsync(student, new AdvisorContactDto { Name = instructor.NameEn, Email = email });
    }

    // ---------- POST /api/instructor/advisees/{studentID}/registration-form/decision ----------
    // Approved: note ignored, AdvisorNote cleared, DecidedAt set.
    // ChangesRequested: note required (at most 500 characters), DecidedAt set.
    // AwaitingSignature (Undo): AdvisorNote and DecidedAt cleared.
    // The signed-in instructor is stored as the form's AdvisorStaffID.

    public async Task<DecisionResponse> DecideAsync(int studentId, DecisionRequest body)
    {
        var instructor = await _instructors.GetAsync();
        var term = await _terms.GetCurrentAsync();
        await GetAdviseeAsync(instructor.StaffID, studentId);

        if (string.IsNullOrWhiteSpace(body.Decision) || !Enum.TryParse<AdvisorDecision>(body.Decision, false, out var decision)
            || !Enum.IsDefined(decision))
            throw ApiException.Validation(new Dictionary<string, string>
            {
                ["decision"] = "Decision must be Approved, ChangesRequested or AwaitingSignature."
            });

        var note = body.Note?.Trim();
        if (decision == AdvisorDecision.ChangesRequested)
        {
            if (string.IsNullOrEmpty(note))
                throw ApiException.Validation(new Dictionary<string, string> { ["note"] = "Please write a note for the student." });
            if (note.Length > 500)
                throw ApiException.Validation(new Dictionary<string, string> { ["note"] = "The note must be at most 500 characters." });
        }

        var form = await _db.RegistrationForms
            .FirstOrDefaultAsync(f => f.StudentID == studentId && f.TermID == term.TermID)
            ?? throw ApiException.NotFound("The student has not saved a registration form.");

        form.Decision = decision;
        form.AdvisorStaffID = instructor.StaffID;
        switch (decision)
        {
            case AdvisorDecision.Approved:
                form.AdvisorNote = null;
                form.DecidedAt = DateTime.UtcNow;
                await _notifications.AddAsync(studentId, NotificationSender.FormApproved,
                    $"Your advisor approved your registration form for {AcademicRules.TermLabel(term.AcademicYear, term.TermName)}.");
                break;
            case AdvisorDecision.ChangesRequested:
                form.AdvisorNote = note;
                form.DecidedAt = DateTime.UtcNow;
                await _notifications.AddAsync(studentId, NotificationSender.FormChangesRequested, note!);
                break;
            default:
                form.AdvisorNote = null;
                form.DecidedAt = null;
                break;
        }
        await _db.SaveChangesAsync();

        return new DecisionResponse { Decision = form.Decision, AdvisorNote = form.AdvisorNote, DecidedAt = form.DecidedAt };
    }

    // 404 not_found when the student is not an advisee of the instructor.
    private async Task<StudentInfo> GetAdviseeAsync(int staffId, int studentId)
    {
        var isAdvisee = await _db.Students.AnyAsync(s => s.PersonID == studentId && s.AdvisorStaffID == staffId);
        if (!isAdvisee) throw ApiException.NotFound("Student not found.");
        return await _students.GetByIdAsync(studentId);
    }
}
