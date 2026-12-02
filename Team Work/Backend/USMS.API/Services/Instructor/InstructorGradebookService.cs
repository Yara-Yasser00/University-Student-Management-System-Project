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
public class InstructorGradebookService
{
    private readonly UsmsDbContext _db;
    private readonly InstructorContextService _instructors;

    public InstructorGradebookService(UsmsDbContext db, InstructorContextService instructors)
    {
        _db = db;
        _instructors = instructors;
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

        var errors = new Dictionary<string, string>();
        var seen = new HashSet<int>();
        for (var i = 0; i < rows.Count; i++)
        {
            var r = rows[i];
            if (r.EnrollmentID is null || !enrollments.ContainsKey(r.EnrollmentID.Value))
                errors[$"marks[{i}].enrollmentID"] = "This student is not enrolled in the course.";
            else if (!seen.Add(r.EnrollmentID.Value))
                errors[$"marks[{i}].enrollmentID"] = "A student appears more than once.";

            CheckMark(r.Attendance, AcademicRules.MaxAttendanceMark, $"marks[{i}].attendance", errors);
            CheckMark(r.Practical, AcademicRules.MaxPracticalMark, $"marks[{i}].practical", errors);
            CheckMark(r.Midterm, AcademicRules.MaxMidtermMark, $"marks[{i}].midterm", errors);
            CheckMark(r.Oral, AcademicRules.MaxOralMark, $"marks[{i}].oral", errors);
            CheckMark(r.Final, AcademicRules.MaxFinalMark, $"marks[{i}].final", errors);
        }
        if (errors.Count > 0) throw ApiException.Validation(errors);

        foreach (var r in rows)
        {
            var e = enrollments[r.EnrollmentID!.Value];
            e.AttendanceMark = r.Attendance;
            e.PracticalMark = r.Practical;
            e.MidtermMark = r.Midterm;
            e.OralMark = r.Oral;
            e.FinalMark = r.Final;
        }
        await _db.SaveChangesAsync();

        return await BuildAsync(await _instructors.GetOfferingAsync(instructor.StaffID, offeringId));
    }

    // A mark is between 0 and its limit, with at most one decimal place.
    private static void CheckMark(decimal? mark, decimal max, string field, IDictionary<string, string> errors)
    {
        if (mark is null) return;
        if (mark < 0 || mark > max)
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

        var missing = await _db.Enrollments.AsNoTracking()
            .Where(e => e.OfferingID == offeringId)
            .SumAsync(e => (e.AttendanceMark == null ? 1 : 0) + (e.PracticalMark == null ? 1 : 0)
                           + (e.MidtermMark == null ? 1 : 0) + (e.OralMark == null ? 1 : 0)
                           + (e.FinalMark == null ? 1 : 0));
        if (missing > 0)
            throw new ApiException(StatusCodes.Status409Conflict, "marks_missing",
                $"{missing} marks are still empty.",
                extra: new Dictionary<string, object?> { ["missingCount"] = missing });

        var offering = await _db.CourseOfferings.FirstAsync(o => o.OfferingID == offeringId);
        offering.ResultStatus = ResultStatus.Submitted;
        offering.SubmittedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        return new SubmitGradebookResponse { Status = offering.ResultStatus };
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
                GroupNumber = e.Group != null ? e.Group.GroupNumber : null,
                Marks = new MarksDto
                {
                    Attendance = e.AttendanceMark, Practical = e.PracticalMark, Midterm = e.MidtermMark,
                    Oral = e.OralMark, Final = e.FinalMark
                }
            })
            .ToListAsync();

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
            GradeScale = scale,
            Students = students
        };
    }
}
