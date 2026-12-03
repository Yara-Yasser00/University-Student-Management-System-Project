using Microsoft.EntityFrameworkCore;
using USMS.API.Dtos.Colleges;
using USMS.API.Dtos.Instructors;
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

    public CollegeResultsService(UsmsDbContext db, ICurrentUser user, TermService terms)
    {
        _db = db;
        _user = user;
        _terms = terms;
    }

    private static decimal? Total(decimal? a, decimal? p, decimal? m, decimal? o, decimal? f)
        => a is null || p is null || m is null || o is null || f is null
            ? null
            : Math.Round(a.Value + p.Value + m.Value + o.Value + f.Value, 1, MidpointRounding.AwayFromZero);

    // ---------- GET /api/college/results?level=&status= ----------
    // counts follow the level filter (not the status filter); passRate is null for Draft / Returned
    // or when no row has all five marks.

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
                o.OfferingID, o.Course.Code, o.Course.Name, o.Course.Level, Instructor = o.InstructorStaff.NameEn,
                o.ResultStatus,
                Marks = o.Enrollments.Select(e => new { e.AttendanceMark, e.PracticalMark, e.MidtermMark, e.OralMark, e.FinalMark }).ToList()
            })
            .ToListAsync();

        int? PassRate(ResultStatus s, IEnumerable<decimal?> totals)
        {
            if (s is ResultStatus.Draft or ResultStatus.Returned) return null;
            var complete = totals.Where(t => t is not null).Select(t => t!.Value).ToList();
            return complete.Count == 0 ? null : AcademicRules.RoundPercent(complete.Count(t => t >= AcademicRules.PassMark), complete.Count);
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
                PassRate = PassRate(r.ResultStatus, r.Marks.Select(m => Total(m.AttendanceMark, m.PracticalMark, m.MidtermMark, m.OralMark, m.FinalMark)))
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
                x.OfferingID, x.Course.Code, x.Course.Name, x.Course.Level, x.Course.CreditHours,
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

        var rows = students.Select(s =>
        {
            var total = Total(s.AttendanceMark, s.PracticalMark, s.MidtermMark, s.OralMark, s.FinalMark);
            string? letter = null, result = null;
            if (total is not null)
            {
                var passed = total >= AcademicRules.PassMark;
                letter = o.CreditHours == 0 ? (passed ? "P" : "F") : (scale.FirstOrDefault(g => total >= g.MinTotal) ?? scale.Last()).Letter;
                result = passed ? "Passed" : "Failed";
            }
            return new ResultStudentDto
            {
                EnrollmentID = s.EnrollmentID, StudentID = s.StudentID, LoginID = s.LoginID, NameEn = s.NameEn,
                Marks = new MarksDto
                {
                    Attendance = s.AttendanceMark, Practical = s.PracticalMark, Midterm = s.MidtermMark,
                    Oral = s.OralMark, Final = s.FinalMark
                },
                Total = total, Letter = letter, Result = result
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
        await _db.SaveChangesAsync();
        return await GetAsync(offeringId);
    }

    // POST .../corrections (college.correctGrades): only on Published (9w C3).
    // One reason and a list of changes for one enrollment; one GradeCorrection row per changed
    // component, written with the Enrollment update in one transaction (Q22).
    public async Task<ResultDetailDto> CorrectAsync(int offeringId, CorrectionRequest body)
    {
        await LoadForActionAsync(offeringId, ResultStatus.Published);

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
            var max = Limit(c.Component.Value);
            if (c.NewMark is null) v.Add($"changes[{i}].newMark", "Enter the new mark.");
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

        await using var tx = await _db.Database.BeginTransactionAsync();
        _db.GradeCorrections.AddRange(rows);
        await _db.SaveChangesAsync();
        await tx.CommitAsync();

        return await GetAsync(offeringId);
    }

    private static decimal Limit(GradeComponent c) => c switch
    {
        GradeComponent.Attendance => AcademicRules.MaxAttendanceMark,
        GradeComponent.Practical => AcademicRules.MaxPracticalMark,
        GradeComponent.Midterm => AcademicRules.MaxMidtermMark,
        GradeComponent.Oral => AcademicRules.MaxOralMark,
        _ => AcademicRules.MaxFinalMark
    };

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
