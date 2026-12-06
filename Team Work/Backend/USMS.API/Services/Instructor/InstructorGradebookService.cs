using Microsoft.EntityFrameworkCore;
using USMS.API.Dtos.Instructors;
using USMS.API.Dtos.Shared;
using USMS.API.Dtos.Students;
using USMS.API.Infrastructure;
using USMS.API.Services.Shared;
using USMS.Data;
using USMS.Data.Enums;

namespace USMS.API.Services.Instructors;

// Gradebook (9m, rules 14). Status is sent as stored; Draft and Returned are editable.
// Mark limits follow the course (rules 14 "Mark distribution"); a deprived student's Final is 0 and locked.
public class InstructorGradebookService
{
    private readonly UsmsDbContext _db;
    private readonly InstructorContextService _instructors;
    private readonly DeprivationService _deprivation;
    private readonly NotificationSender _notifications;

    public InstructorGradebookService(UsmsDbContext db, InstructorContextService instructors, DeprivationService deprivation,
        NotificationSender notifications)
    {
        _notifications = notifications;
        _db = db;
        _instructors = instructors;
        _deprivation = deprivation;
    }

    private static bool IsEditable(ResultStatus status) => status is ResultStatus.Draft or ResultStatus.Returned;

    private static ApiException Locked()
        => new(StatusCodes.Status409Conflict, "gradebook_locked", "The grades of this course can no longer be edited.");

    // ---------- GET /api/instructor/offerings/{offeringID}/gradebook ----------

    public async Task<GradebookDto> GetAsync(int offeringId)
    {
        var instructor = await _instructors.GetAsync();
        var offering = await _instructors.GetOfferingAsync(instructor.StaffID, offeringId);
        return await BuildAsync(offering);
    }

    // ---------- PUT /api/instructor/offerings/{offeringID}/gradebook (Save draft) ----------
    // instructor.enterGrades is checked by the controller filter.
    // Each row updates the five marks of one enrollment (null = not entered).

    public async Task<GradebookDto> SaveAsync(int offeringId, SaveGradebookRequest body)
    {
        var instructor = await _instructors.GetAsync();
        var offering = await _instructors.GetOfferingAsync(instructor.StaffID, offeringId);
        if (!IsEditable(offering.ResultStatus)) throw Locked();

        var rows = body.Marks ?? new List<MarkRowRequest>();
        var enrollments = await _db.Enrollments
            .Where(e => e.OfferingID == offeringId)
            .ToDictionaryAsync(e => e.EnrollmentID);

        var limits = AcademicRules.GetMarkLimits(offering.CourseName, offering.ActivityType);
        var deprived = await _deprivation.DeprivedAsync(enrollments.Keys.ToList());

        var errors = new Dictionary<string, string>();
        var seen = new HashSet<int>();
        for (var i = 0; i < rows.Count; i++)
        {
            var r = rows[i];
            if (r.EnrollmentID is null || !enrollments.ContainsKey(r.EnrollmentID.Value))
                errors[$"marks[{i}].enrollmentID"] = "This student is not enrolled in the course.";
            else if (!seen.Add(r.EnrollmentID.Value))
                errors[$"marks[{i}].enrollmentID"] = "A student appears more than once.";

            var values = ToValues(r);
            foreach (var c in MarkSheet.Components)
                CheckMark(values[c], c, limits, $"marks[{i}].{FieldName(c)}", errors);

            if (r.EnrollmentID is not null && deprived.Contains(r.EnrollmentID.Value)
                && limits.Uses(GradeComponent.Final) && r.Final is not null && r.Final != 0)
                errors[$"marks[{i}].final"] = "The student is deprived of the final exam.";
        }
        if (errors.Count > 0) throw ApiException.Validation(errors);

        foreach (var r in rows)
        {
            var e = enrollments[r.EnrollmentID!.Value];
            var sheet = new MarkSheet(limits, ToValues(r), deprived.Contains(e.EnrollmentID));
            e.AttendanceMark = sheet.Effective(GradeComponent.Attendance);
            e.PracticalMark = sheet.Effective(GradeComponent.Practical);
            e.MidtermMark = sheet.Effective(GradeComponent.Midterm);
            e.OralMark = sheet.Effective(GradeComponent.Oral);
            e.FinalMark = sheet.Effective(GradeComponent.Final);
        }
        await _db.SaveChangesAsync();

        return await BuildAsync(await _instructors.GetOfferingAsync(instructor.StaffID, offeringId));
    }

    private static MarkValues ToValues(MarkRowRequest r) => new(r.Attendance, r.Practical, r.Midterm, r.Oral, r.Final);

    private static string FieldName(GradeComponent c) => c.ToString().ToLowerInvariant();

    // A mark is between 0 and the course limit, with at most one decimal place;
    // a component the course does not use must stay empty.
    private static void CheckMark(decimal? mark, GradeComponent component, MarkLimits limits, string field,
        IDictionary<string, string> errors)
    {
        if (mark is null) return;
        var max = limits[component];
        if (max == 0)
            errors[field] = $"This course has no {FieldName(component)} mark.";
        else if (mark < 0 || mark > max)
            errors[field] = $"The mark must be between 0 and {max:0}.";
        else if (decimal.Round(mark.Value, 1) != mark.Value)
            errors[field] = "The mark can have one decimal place only.";
    }

    // ---------- POST /api/instructor/offerings/{offeringID}/gradebook/submit ----------
    // instructor.submitGrades (and its parent instructor.enterGrades) is checked by the controller filter.

    public async Task<SubmitGradebookResponse> SubmitAsync(int offeringId)
    {
        var instructor = await _instructors.GetAsync();
        var info = await _instructors.GetOfferingAsync(instructor.StaffID, offeringId);
        if (!IsEditable(info.ResultStatus)) throw Locked();

        var missing = (await SheetsAsync(info)).Values.Sum(s => s.MissingCount());
        if (missing > 0)
            throw new ApiException(StatusCodes.Status409Conflict, "marks_missing",
                $"{missing} marks are still empty.",
                extra: new Dictionary<string, object?> { ["missingCount"] = missing });

        var offering = await _db.CourseOfferings.FirstAsync(o => o.OfferingID == offeringId);
        offering.ResultStatus = ResultStatus.Submitted;
        offering.SubmittedAt = DateTime.UtcNow;
        var collegeCode = await _db.Courses.AsNoTracking().Where(c => c.CourseID == info.CourseID).Select(c => c.CollegeCode).FirstAsync();
        await _notifications.AddToCollegeAdminAsync(collegeCode, NotificationSender.ResultsSubmitted,
            $"{info.CourseCode} {info.CourseName}: results submitted by {instructor.NameEn}.");
        await _db.SaveChangesAsync();

        return new SubmitGradebookResponse { Status = offering.ResultStatus };
    }

    // Mark sheet of every enrollment of the offering (limits of the course, deprivation).
    private async Task<Dictionary<int, MarkSheet>> SheetsAsync(OfferingInfo offering)
    {
        var limits = AcademicRules.GetMarkLimits(offering.CourseName, offering.ActivityType);
        var enrollments = _db.Enrollments.Where(e => e.OfferingID == offering.OfferingID);
        var deprived = await _deprivation.DeprivedAsync(enrollments);
        var marks = await enrollments.AsNoTracking()
            .Select(e => new { e.EnrollmentID, e.AttendanceMark, e.PracticalMark, e.MidtermMark, e.OralMark, e.FinalMark })
            .ToListAsync();
        return marks.ToDictionary(m => m.EnrollmentID, m => new MarkSheet(limits,
            new MarkValues(m.AttendanceMark, m.PracticalMark, m.MidtermMark, m.OralMark, m.FinalMark),
            deprived.Contains(m.EnrollmentID)));
    }

    // F for a deprived student (even with empty marks); otherwise null until every used mark is
    // entered; P / F for a 0-credit course.
    private static string? Letter(MarkSheet sheet, byte creditHours, List<GradeScaleDto> scale)
    {
        if (sheet.Deprived) return "F";
        if (!sheet.IsComplete) return null;
        if (creditHours == 0) return sheet.Passed ? "P" : "F";
        return (scale.FirstOrDefault(g => sheet.Total >= g.MinTotal) ?? scale.Last()).Letter;
    }

    // ---------- Shape ----------

    private async Task<GradebookDto> BuildAsync(OfferingInfo offering)
    {
        var term = await _db.AcademicTerms.AsNoTracking().FirstAsync(t => t.TermID == offering.TermID);
        var scale = await _db.GradeScales.AsNoTracking()
            .OrderByDescending(g => g.MinTotal)
            .Select(g => new GradeScaleDto { Letter = g.Letter, MinTotal = g.MinTotal, GradePoints = g.GradePoints })
            .ToListAsync();

        var students = await _db.Enrollments.AsNoTracking()
            .Where(e => e.OfferingID == offering.OfferingID)
            .OrderBy(e => e.Student.NameEn)
            .Select(e => new GradebookStudentDto
            {
                EnrollmentID = e.EnrollmentID,
                StudentID = e.StudentID,
                LoginID = e.Student.UserAccount!.LoginID,
                NameEn = e.Student.NameEn,
                GroupNumber = e.Group != null ? e.Group.GroupNumber : null
            })
            .ToListAsync();

        var sheets = await SheetsAsync(offering);
        foreach (var row in students)
        {
            var sheet = sheets[row.EnrollmentID];
            row.Marks = new MarksDto
            {
                Attendance = sheet.Effective(GradeComponent.Attendance),
                Practical = sheet.Effective(GradeComponent.Practical),
                Midterm = sheet.Effective(GradeComponent.Midterm),
                Oral = sheet.Effective(GradeComponent.Oral),
                Final = sheet.Effective(GradeComponent.Final)
            };
            row.Deprived = sheet.Deprived;
            row.Passed = sheet.PassedIfComplete;
            row.Letter = Letter(sheet, offering.CreditHours, scale);
        }
        var limits = AcademicRules.GetMarkLimits(offering.CourseName, offering.ActivityType);

        return new GradebookDto
        {
            Term = new TermLabelDto { AcademicYear = term.AcademicYear, TermName = term.TermName },
            Course = new GradebookCourseDto
            {
                OfferingID = offering.OfferingID, CourseCode = offering.CourseCode,
                CourseName = offering.CourseName, Level = offering.Level
            },
            Status = offering.ResultStatus,
            ReturnReason = offering.ResultStatus == ResultStatus.Returned ? offering.ReturnReason : null,
            GroupType = offering.GroupType,
            Groups = offering.Groups.Select(g => new GroupNumberDto { GroupNumber = g.GroupNumber }).ToList(),
            Limits = MarkLimitsDto.From(limits),
            GradeScale = scale,
            Students = students
        };
    }
}
