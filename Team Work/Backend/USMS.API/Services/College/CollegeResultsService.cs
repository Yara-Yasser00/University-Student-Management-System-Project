using Microsoft.EntityFrameworkCore;
using USMS.API.Dtos.Colleges;
using USMS.API.Dtos.Instructors;
using USMS.API.Dtos.Shared;
using USMS.API.Dtos.Students;
using USMS.API.Infrastructure;
using USMS.API.Services.Shared;
using USMS.Data;
using USMS.Data.Entities;
using USMS.Data.Enums;

namespace USMS.API.Services.Colleges;

// Results of the admin's college (9s, 9w C3, Q22, rules 9.3 note 3).
// approve / return only from Submitted; publish only from Approved; corrections only from Published.
// Any other status → 409 invalid_status. Each action answers the detail shape.
public class CollegeResultsService
{
    private const string CorrectionReasonMessage = "Required. Example: Midterm re-marked after student appeal.";

    private readonly UsmsDbContext _db;
    private readonly ICurrentUser _user;
    private readonly TermService _terms;
    private readonly DeprivationService _deprivation;
    private readonly NotificationSender _notifications;
    private readonly StudentLevelService _levels;

    public CollegeResultsService(UsmsDbContext db, ICurrentUser user, TermService terms, DeprivationService deprivation,
        NotificationSender notifications, StudentLevelService levels)
    {
        _notifications = notifications;
        _levels = levels;
        _db = db;
        _user = user;
        _terms = terms;
        _deprivation = deprivation;
    }

    // Total of the marks the course uses; null until all of them are entered.
    private static decimal? Total(MarkSheet sheet)
        => sheet.IsComplete ? Math.Round(sheet.Total, 1, MidpointRounding.AwayFromZero) : null;

    // ---------- GET /api/college/results?level=&status= ----------
    // counts follow the level filter (not the status filter); passRate is null for Draft / Returned
    // or when no row has all the marks the course uses.

    public async Task<ResultsListDto> ListAsync(AcademicLevel? level, ResultStatus? status)
    {
        var code = _user.RequiredCollegeCode;
        var term = await _terms.GetCurrentAsync();

        var query = _db.CourseOfferings.AsNoTracking().Where(o => o.TermID == term.TermID && o.Course.CollegeCode == code);
        if (level is not null) query = query.Where(o => o.Course.Level == level);

        var rows = await query
            .OrderBy(o => o.Course.Code)
            .Select(o => new
            {
                o.OfferingID, o.Course.Code, o.Course.Name, o.Course.Level, o.Course.ActivityType,
                Instructor = o.InstructorStaff.NameEn, o.ResultStatus,
                Marks = o.Enrollments.Select(e => new { e.EnrollmentID, e.AttendanceMark, e.PracticalMark, e.MidtermMark, e.OralMark, e.FinalMark }).ToList()
            })
            .ToListAsync();
        var offeringIds = rows.Select(r => r.OfferingID).ToList();
        var deprived = await _deprivation.DeprivedAsync(_db.Enrollments.Where(e => offeringIds.Contains(e.OfferingID)));

        int? PassRate(ResultStatus s, IEnumerable<MarkSheet> sheets)
        {
            if (s is ResultStatus.Draft or ResultStatus.Returned) return null;
            var complete = sheets.Where(x => x.IsComplete).ToList();
            return complete.Count == 0 ? null : AcademicRules.RoundPercent(complete.Count(x => x.Passed), complete.Count);
        }

        return new ResultsListDto
        {
            Term = new TermLabelDto { AcademicYear = term.AcademicYear, TermName = term.TermName },
            Counts = new ResultCountsDto
            {
                Draft = rows.Count(r => r.ResultStatus == ResultStatus.Draft),
                Submitted = rows.Count(r => r.ResultStatus == ResultStatus.Submitted),
                Approved = rows.Count(r => r.ResultStatus == ResultStatus.Approved),
                Returned = rows.Count(r => r.ResultStatus == ResultStatus.Returned),
                Published = rows.Count(r => r.ResultStatus == ResultStatus.Published)
            },
            Items = rows.Where(r => status is null || r.ResultStatus == status).Select(r => new ResultListItemDto
            {
                OfferingID = r.OfferingID, CourseCode = r.Code, CourseName = r.Name, Level = r.Level,
                InstructorName = r.Instructor, StudentCount = r.Marks.Count, Status = r.ResultStatus,
                PassRate = PassRate(r.ResultStatus, r.Marks.Select(m => MarkSheet.For(r.Name, r.ActivityType,
                    new MarkValues(m.AttendanceMark, m.PracticalMark, m.MidtermMark, m.OralMark, m.FinalMark),
                    deprived.Contains(m.EnrollmentID))))
            }).ToList()
        };
    }

    // ---------- GET /api/college/results/{offeringID} ----------

    public async Task<ResultDetailDto> GetAsync(int offeringId)
    {
        var code = _user.RequiredCollegeCode;
        var o = await _db.CourseOfferings.AsNoTracking()
            .Where(x => x.OfferingID == offeringId && x.Course.CollegeCode == code)
            .Select(x => new
            {
                x.OfferingID, x.Course.Code, x.Course.Name, x.Course.Level, x.Course.CreditHours, x.Course.ActivityType,
                Instructor = x.InstructorStaff.NameEn, x.ResultStatus, x.ReturnReason, x.Term.AcademicYear, x.Term.TermName
            })
            .FirstOrDefaultAsync() ?? throw ApiException.NotFound("Course not found.");

        var scale = await _db.GradeScales.AsNoTracking().OrderByDescending(g => g.MinTotal).ToListAsync();
        var students = await _db.Enrollments.AsNoTracking()
            .Where(e => e.OfferingID == offeringId)
            .OrderBy(e => e.Student.NameEn)
            .Select(e => new
            {
                e.EnrollmentID, e.StudentID, e.Student.UserAccount!.LoginID, e.Student.NameEn,
                e.AttendanceMark, e.PracticalMark, e.MidtermMark, e.OralMark, e.FinalMark
            })
            .ToListAsync();
        var limits = AcademicRules.GetMarkLimits(o.Name, o.ActivityType);
        var deprived = await _deprivation.DeprivedAsync(_db.Enrollments.Where(e => e.OfferingID == offeringId));

        // A deprived student is F (0 grade points) and Failed whatever the total, even with empty
        // marks (rules 14 "FCAI bylaw"); the total stays null until every used mark is entered.
        var rows = students.Select(s =>
        {
            var sheet = new MarkSheet(limits,
                new MarkValues(s.AttendanceMark, s.PracticalMark, s.MidtermMark, s.OralMark, s.FinalMark),
                deprived.Contains(s.EnrollmentID));
            var total = Total(sheet);
            string? letter = null, result = null;
            if (sheet.Deprived)
            {
                letter = "F";
                result = "Failed";
            }
            else if (total is not null)
            {
                var passed = sheet.Passed;
                letter = o.CreditHours == 0
                    ? (passed ? "P" : "F")
                    : (scale.FirstOrDefault(g => total >= g.MinTotal) ?? scale.Last()).Letter;
                result = passed ? "Passed" : "Failed";
            }
            return new ResultStudentDto
            {
                EnrollmentID = s.EnrollmentID, StudentID = s.StudentID, LoginID = s.LoginID, NameEn = s.NameEn,
                Marks = new MarksDto
                {
                    Attendance = sheet.Effective(GradeComponent.Attendance),
                    Practical = sheet.Effective(GradeComponent.Practical),
                    Midterm = sheet.Effective(GradeComponent.Midterm),
                    Oral = sheet.Effective(GradeComponent.Oral),
                    Final = sheet.Effective(GradeComponent.Final)
                },
                Total = total, Letter = letter, Result = result, Deprived = sheet.Deprived
            };
        }).ToList();

        var passedCount = rows.Count(r => r.Result == "Passed");
        var failedCount = rows.Count(r => r.Result == "Failed");

        var corrections = await _db.GradeCorrections.AsNoTracking()
            .Where(c => c.Enrollment.OfferingID == offeringId)
            .OrderBy(c => c.CorrectedAt).ThenBy(c => c.CorrectionID)
            .Select(c => new CorrectionDto
            {
                CorrectionID = c.CorrectionID, StudentNameEn = c.Enrollment.Student.NameEn, Component = c.Component,
                OldMark = c.OldMark, NewMark = c.NewMark, Reason = c.Reason,
                CorrectedByName = c.CorrectedByAdmin.NameEn, CorrectedAt = c.CorrectedAt
            })
            .ToListAsync();

        return new ResultDetailDto
        {
            Term = new TermLabelDto { AcademicYear = o.AcademicYear, TermName = o.TermName },
            Course = new ResultCourseHeaderDto
            {
                OfferingID = o.OfferingID, CourseCode = o.Code, CourseName = o.Name, Level = o.Level, CreditHours = o.CreditHours
            },
            InstructorName = o.Instructor,
            Status = o.ResultStatus,
            ReturnReason = o.ResultStatus == ResultStatus.Returned ? o.ReturnReason : null,
            Limits = MarkLimitsDto.From(limits),
            Summary = new ResultSummaryDto
            {
                Passed = passedCount, Failed = failedCount,
                SuccessRate = AcademicRules.RoundPercent(passedCount, passedCount + failedCount),
                Incomplete = rows.Count(r => r.Total is null)
            },
            Students = rows,
            Corrections = corrections
        };
    }

    // ---------- Status actions ----------

    private async Task<CourseOffering> LoadForActionAsync(int offeringId, params ResultStatus[] allowed)
    {
        var code = _user.RequiredCollegeCode;
        var offering = await _db.CourseOfferings.FirstOrDefaultAsync(o => o.OfferingID == offeringId && o.Course.CollegeCode == code)
                       ?? throw ApiException.NotFound("Course not found.");
        if (!allowed.Contains(offering.ResultStatus))
            throw new ApiException(StatusCodes.Status409Conflict, "invalid_status",
                $"This action is not allowed while the results are {offering.ResultStatus}.");
        return offering;
    }

    // POST .../approve (college.approveResults): Submitted → Approved.
    public async Task<ResultDetailDto> ApproveAsync(int offeringId)
    {
        var offering = await LoadForActionAsync(offeringId, ResultStatus.Submitted);
        offering.ResultStatus = ResultStatus.Approved;
        offering.ApprovedByAdminID = _user.PersonID;
        offering.ApprovedAt = DateTime.UtcNow;
        var course = await CourseOfAsync(offeringId);
        await _notifications.AddAsync(offering.InstructorStaffID, NotificationSender.ResultsApproved,
            $"{course.Code} {course.Name}: results approved.");
        await _db.SaveChangesAsync();
        return await GetAsync(offeringId);
    }

    // POST .../return (college.approveResults): Submitted → Returned with a non-blank reason.
    public async Task<ResultDetailDto> ReturnAsync(int offeringId, ReturnRequest body)
    {
        var offering = await LoadForActionAsync(offeringId, ResultStatus.Submitted);
        var v = new FieldValidator();
        var reason = v.Required(body.Reason, "reason", "Enter the reason for returning the results.", 300);
        v.ThrowIfAny();

        offering.ResultStatus = ResultStatus.Returned;
        offering.ReturnReason = reason;
        var course = await CourseOfAsync(offeringId);
        await _notifications.AddAsync(offering.InstructorStaffID, NotificationSender.ResultsReturned, $"{course.Code}: {reason}");
        await _db.SaveChangesAsync();
        return await GetAsync(offeringId);
    }

    // POST .../publish (college.publishResults): Approved → Published.
    public async Task<ResultDetailDto> PublishAsync(int offeringId)
    {
        var offering = await LoadForActionAsync(offeringId, ResultStatus.Approved);
        offering.ResultStatus = ResultStatus.Published;
        offering.PublishedByAdminID = _user.PersonID;
        offering.PublishedAt = DateTime.UtcNow;

        // Every enrolled student and the instructor are notified; the students' levels are recomputed.
        var course = await CourseOfAsync(offeringId);
        var studentIds = await _db.Enrollments.AsNoTracking().Where(e => e.OfferingID == offeringId).Select(e => e.StudentID).ToListAsync();
        await _notifications.AddAsync(studentIds.Append(offering.InstructorStaffID), NotificationSender.ResultsPublished,
            $"{course.Code} {course.Name}: results are published.");

        await using var tx = await _db.Database.BeginTransactionAsync();
        await _db.SaveChangesAsync();
        await _levels.RecomputeOfferingAsync(offeringId);
        await _db.SaveChangesAsync();
        await tx.CommitAsync();
        return await GetAsync(offeringId);
    }

    private async Task<(string Code, string Name)> CourseOfAsync(int offeringId)
    {
        var c = await _db.CourseOfferings.AsNoTracking().Where(o => o.OfferingID == offeringId)
            .Select(o => new { o.Course.Code, o.Course.Name }).FirstAsync();
        return (c.Code, c.Name);
    }

    // POST .../corrections (college.correctGrades): only on Published (9w C3).
    // One reason and a list of changes for one enrollment; one GradeCorrection row per changed
    // component, written with the Enrollment update in one transaction (Q22).
    public async Task<ResultDetailDto> CorrectAsync(int offeringId, CorrectionRequest body)
    {
        await LoadForActionAsync(offeringId, ResultStatus.Published);
        var course = await _db.CourseOfferings.AsNoTracking().Where(o => o.OfferingID == offeringId)
            .Select(o => new { o.Course.Name, o.Course.ActivityType }).FirstAsync();
        var limits = AcademicRules.GetMarkLimits(course.Name, course.ActivityType);

        var v = new FieldValidator();
        var reason = v.Required(body.Reason, "reason", CorrectionReasonMessage, 300);
        Enrollment? enrollment = null;
        if (body.EnrollmentID is null) v.Add("enrollmentID", "Choose a student.");
        else
        {
            enrollment = await _db.Enrollments.FirstOrDefaultAsync(e => e.EnrollmentID == body.EnrollmentID && e.OfferingID == offeringId);
            if (enrollment is null) v.Add("enrollmentID", "This student is not enrolled in the course.");
        }

        var changes = body.Changes ?? new List<CorrectionChangeRequest>();
        if (changes.Count == 0) v.Add("changes", "Change at least one mark.");
        for (var i = 0; i < changes.Count; i++)
        {
            var c = changes[i];
            if (c.Component is null || !Enum.IsDefined(c.Component.Value))
            {
                v.Add($"changes[{i}].component", "Choose Attendance, Practical, Midterm, Oral or Final.");
                continue;
            }
            var max = limits[c.Component.Value];
            if (c.NewMark is null) v.Add($"changes[{i}].newMark", "Enter the new mark.");
            else if (max == 0) v.Add($"changes[{i}].newMark", $"This course has no {c.Component.Value.ToString().ToLowerInvariant()} mark.");
            else if (c.Component == GradeComponent.Final && c.NewMark != 0 && enrollment is not null
                     && (await _deprivation.DeprivedAsync(new[] { enrollment.EnrollmentID })).Count > 0)
                v.Add($"changes[{i}].newMark", "The student is deprived of the final exam.");
            else if (c.NewMark < 0 || c.NewMark > max) v.Add($"changes[{i}].newMark", $"The mark must be between 0 and {max:0}.");
            else if (decimal.Round(c.NewMark.Value, 1) != c.NewMark.Value) v.Add($"changes[{i}].newMark", "The mark can have one decimal place only.");
        }
        if (changes.Where(c => c.Component is not null).GroupBy(c => c.Component).Any(g => g.Count() > 1))
            v.Add("changes", "Each component can be changed once.");
        v.ThrowIfAny();

        var now = DateTime.UtcNow;
        var rows = new List<GradeCorrection>();
        foreach (var c in changes)
        {
            var old = Get(enrollment!, c.Component!.Value);
            if (old == c.NewMark) continue; // unchanged component: no row
            rows.Add(new GradeCorrection
            {
                EnrollmentID = enrollment!.EnrollmentID, CorrectedByAdminID = _user.PersonID, Component = c.Component.Value,
                OldMark = old, NewMark = c.NewMark!.Value, Reason = reason!, CorrectedAt = now
            });
            Set(enrollment!, c.Component.Value, c.NewMark.Value);
        }
        if (rows.Count == 0)
            throw ApiException.Validation(new Dictionary<string, string> { ["changes"] = "No mark was changed." });

        // The student is told about each corrected mark; the level is recomputed in the same transaction.
        var courseCode = (await CourseOfAsync(offeringId)).Code;
        foreach (var row in rows)
            await _notifications.AddAsync(enrollment!.StudentID, NotificationSender.GradeCorrected,
                $"{courseCode}: your {row.Component.ToString().ToLowerInvariant()} mark was corrected.");

        await using var tx = await _db.Database.BeginTransactionAsync();
        _db.GradeCorrections.AddRange(rows);
        await _db.SaveChangesAsync();
        await _levels.RecomputeOfferingAsync(offeringId);
        await _db.SaveChangesAsync();
        await tx.CommitAsync();

        return await GetAsync(offeringId);
    }

    private static decimal? Get(Enrollment e, GradeComponent c) => c switch
    {
        GradeComponent.Attendance => e.AttendanceMark,
        GradeComponent.Practical => e.PracticalMark,
        GradeComponent.Midterm => e.MidtermMark,
        GradeComponent.Oral => e.OralMark,
        _ => e.FinalMark
    };

    private static void Set(Enrollment e, GradeComponent c, decimal value)
    {
        switch (c)
        {
            case GradeComponent.Attendance: e.AttendanceMark = value; break;
            case GradeComponent.Practical: e.PracticalMark = value; break;
            case GradeComponent.Midterm: e.MidtermMark = value; break;
            case GradeComponent.Oral: e.OralMark = value; break;
            default: e.FinalMark = value; break;
        }
    }
}
