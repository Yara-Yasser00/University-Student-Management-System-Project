using Microsoft.EntityFrameworkCore;
using USMS.API.Dtos.Colleges;
using USMS.API.Dtos.Students;
using USMS.API.Infrastructure;
using USMS.API.Services.Shared;
using USMS.Data;
using USMS.Data.Entities;
using USMS.Data.Enums;

namespace USMS.API.Services.Colleges;

// Exams of the current term (9s, Q21, Q24). Conflicts come from the shared ExamConflictService.
// An edit of a Published type sets UnpublishedChanges; Draft stays Draft.
public class CollegeExamService
{
    private readonly UsmsDbContext _db;
    private readonly ICurrentUser _user;
    private readonly TermService _terms;
    private readonly ExamConflictService _conflicts;

    public CollegeExamService(UsmsDbContext db, ICurrentUser user, TermService terms, ExamConflictService conflicts)
    {
        _db = db;
        _user = user;
        _terms = terms;
        _conflicts = conflicts;
    }

    private static ExamType RequireType(ExamType? type)
        => type ?? throw ApiException.Validation(new Dictionary<string, string> { ["type"] = "Choose Midterm or Final." });

    // A type with no ExamPublication row is Draft.
    private async Task<Dictionary<ExamType, PublicationStatus>> StatusesAsync(string code, int termId)
    {
        var rows = await _db.ExamPublications.AsNoTracking()
            .Where(p => p.CollegeCode == code && p.TermID == termId)
            .ToDictionaryAsync(p => p.ExamType, p => p.Status);
        return Enum.GetValues<ExamType>().ToDictionary(t => t, t => rows.GetValueOrDefault(t, PublicationStatus.Draft));
    }

    private static ExamConflictDto ToDto(ExamConflict c) => new()
    {
        Type = c.Type, First = c.First, Second = c.Second, Date = c.Date, From = c.From, To = c.To, Message = c.Message
    };

    // ---------- GET /api/college/exams?type=&level= ----------
    // conflicts are computed over all exams of the type (not only the filtered level).

    public async Task<ExamsAdminPageDto> GetAsync(ExamType? type, AcademicLevel? level)
    {
        var examType = RequireType(type);
        var code = _user.RequiredCollegeCode;
        var term = await _terms.GetCurrentAsync();
        var statuses = await StatusesAsync(code, term.TermID);

        var query = _db.Exams.AsNoTracking()
            .Where(x => x.ExamType == examType && x.Offering.TermID == term.TermID && x.Offering.Course.CollegeCode == code);
        if (level is not null) query = query.Where(x => x.Offering.Course.Level == level);
        var ids = await query.Select(x => x.ExamID).ToListAsync();

        return new ExamsAdminPageDto
        {
            Term = new TermLabelDto { AcademicYear = term.AcademicYear, TermName = term.TermName },
            Type = examType,
            Status = statuses[examType],
            Statuses = statuses.ToDictionary(s => s.Key.ToString(), s => s.Value),
            Exams = (await ExamDtosAsync(ids)).OrderBy(e => e.ExamDate).ThenBy(e => e.StartTime).ToList(),
            Conflicts = (await _conflicts.GetAsync(code, term.TermID, examType)).Select(ToDto).ToList()
        };
    }

    private static bool IsCompleted(DateOnly date, TimeOnly end) => date.ToDateTime(end) <= CairoTime.Now;

    private async Task<List<AdminExamDto>> ExamDtosAsync(List<int> examIds)
    {
        var exams = await _db.Exams.AsNoTracking()
            .Where(x => examIds.Contains(x.ExamID))
            .Select(x => new AdminExamDto
            {
                ExamID = x.ExamID, OfferingID = x.OfferingID, CourseCode = x.Offering.Course.Code,
                CourseName = x.Offering.Course.Name, Level = x.Offering.Course.Level,
                ExamDate = x.ExamDate, StartTime = x.StartTime, EndTime = x.EndTime,
                RoomCode = x.RoomCode, RoomCapacity = x.Room.Capacity,
                RegisteredCount = x.Offering.Enrollments.Count(),
                CommitteeName = x.CommitteeName, HeadStaffID = x.HeadStaffID, HeadName = x.HeadStaff.NameEn,
                SeatsAssigned = x.ExamSeats.Any()
            })
            .ToListAsync();
        foreach (var e in exams) e.Completed = IsCompleted(e.ExamDate, e.EndTime);
        return exams;
    }

    // ---------- POST /api/college/exams (college.exams) ----------

    public async Task<AdminExamDto> CreateAsync(ExamSaveRequest body)
    {
        var code = _user.RequiredCollegeCode;
        var term = await _terms.GetCurrentAsync();

        var v = new FieldValidator();
        CourseOffering? offering = null;
        if (body.OfferingID is null) v.Add("offeringID", "Choose a course.");
        else
        {
            offering = await _db.CourseOfferings.Include(o => o.Course)
                .FirstOrDefaultAsync(o => o.OfferingID == body.OfferingID && o.TermID == term.TermID && o.Course.CollegeCode == code);
            if (offering is null) v.Add("offeringID", "Choose a course offered this term.");
        }
        if (body.ExamType is null) v.Add("examType", "Choose Midterm or Final.");
        var (room, committee) = await ValidateAsync(body, code, term, v);
        v.ThrowIfAny();

        if (await _db.Exams.AnyAsync(x => x.OfferingID == offering!.OfferingID && x.ExamType == body.ExamType))
            throw new ApiException(StatusCodes.Status409Conflict, "exam_exists",
                $"{offering!.Course.Code} already has a {body.ExamType} exam.");

        var registered = await _db.Enrollments.CountAsync(e => e.OfferingID == offering!.OfferingID);
        await ThrowOnConflictAsync(code, term.TermID, body.ExamType!.Value, 0, offering!.Course, body, room, registered);

        var exam = new Exam
        {
            OfferingID = offering.OfferingID, ExamType = body.ExamType.Value, ExamDate = body.ExamDate!.Value,
            StartTime = body.StartTime!.Value, EndTime = body.EndTime!.Value, RoomCode = room.RoomCode,
            CommitteeName = committee!, HeadStaffID = body.HeadStaffID!.Value
        };
        _db.Exams.Add(exam);
        await MarkTypeEditedAsync(code, term.TermID, exam.ExamType);
        await _db.SaveChangesAsync();

        return (await ExamDtosAsync(new List<int> { exam.ExamID })).First();
    }

    // ---------- PUT /api/college/exams/{examID} (college.exams) ----------

    public async Task<AdminExamDto> UpdateAsync(int examId, ExamSaveRequest body)
    {
        var code = _user.RequiredCollegeCode;
        var term = await _terms.GetCurrentAsync();
        var exam = await _db.Exams.Include(x => x.Offering).ThenInclude(o => o.Course)
                       .FirstOrDefaultAsync(x => x.ExamID == examId && x.Offering.TermID == term.TermID
                                                 && x.Offering.Course.CollegeCode == code)
                   ?? throw ApiException.NotFound("Exam not found.");
        if (IsCompleted(exam.ExamDate, exam.EndTime))
            throw new ApiException(StatusCodes.Status409Conflict, "exam_completed",
                "This exam has already taken place and cannot be changed.");

        var v = new FieldValidator();
        var (room, committee) = await ValidateAsync(body, code, term, v);
        v.ThrowIfAny();

        var registered = await _db.Enrollments.CountAsync(e => e.OfferingID == exam.OfferingID);
        await ThrowOnConflictAsync(code, term.TermID, exam.ExamType, examId, exam.Offering.Course, body, room, registered);

        exam.ExamDate = body.ExamDate!.Value;
        exam.StartTime = body.StartTime!.Value;
        exam.EndTime = body.EndTime!.Value;
        exam.RoomCode = room.RoomCode;
        exam.CommitteeName = committee!;
        exam.HeadStaffID = body.HeadStaffID!.Value;
        await MarkTypeEditedAsync(code, term.TermID, exam.ExamType);
        await _db.SaveChangesAsync();

        return (await ExamDtosAsync(new List<int> { examId })).First();
    }

    // Date and times required, date inside the term dates, end after start; room of the college or shared; committee name;
    // head = an active Instructor of the college.
    private async Task<(Room Room, string? Committee)> ValidateAsync(ExamSaveRequest body, string code, AcademicTerm term, FieldValidator v)
    {
        if (body.ExamDate is null) v.Add("examDate", "Choose the exam date.");
        else if (body.ExamDate < term.StartDate || body.ExamDate > term.EndDate) v.Add("examDate", "The exam date must be inside the term dates.");
        if (body.StartTime is null) v.Add("startTime", "Choose the start time.");
        if (body.EndTime is null) v.Add("endTime", "Choose the end time.");
        else if (body.StartTime is not null && body.EndTime <= body.StartTime) v.Add("endTime", "The end time must be after the start time.");
        var committee = v.Required(body.CommitteeName, "committeeName", "Enter the committee name.", 100);

        if (body.HeadStaffID is null) v.Add("headStaffID", "Choose the committee head.");
        else if (!await _db.StaffMembers.AnyAsync(s => s.PersonID == body.HeadStaffID && s.StaffType == StaffType.Instructor
                                                       && s.Status == EntityStatus.Active && s.Department.CollegeCode == code))
            v.Add("headStaffID", "Choose an active instructor of this college.");

        var rc = body.RoomCode?.Trim();
        Room? room = null;
        if (string.IsNullOrEmpty(rc)) v.Add("roomCode", "Choose a room.");
        else
        {
            room = await _db.Rooms.AsNoTracking().FirstOrDefaultAsync(r => r.RoomCode == rc && (r.CollegeCode == null || r.CollegeCode == code));
            if (room is null) v.Add("roomCode", "Choose a room of this college.");
        }
        return (room ?? new Room(), committee);
    }

    // 409 exam_conflict with the conflicts of this exam; the change is not applied.
    private async Task ThrowOnConflictAsync(string code, int termId, ExamType type, int examId, Course course,
        ExamSaveRequest body, Room room, int registered)
    {
        var departmentIds = await _db.DepartmentCourses.AsNoTracking()
            .Where(d => d.CourseID == course.CourseID).Select(d => d.DepartmentID).ToListAsync();
        var candidate = new ExamSlot
        {
            ExamID = examId, CourseCode = course.Code, Level = course.Level, DepartmentIDs = departmentIds, ExamDate = body.ExamDate!.Value,
            StartTime = body.StartTime!.Value, EndTime = body.EndTime!.Value, RoomCode = room.RoomCode,
            Capacity = room.Capacity, Registered = registered,
            HeadStaffID = body.HeadStaffID!.Value,
            HeadName = await _db.StaffMembers.AsNoTracking().Where(s => s.PersonID == body.HeadStaffID).Select(s => s.NameEn).FirstAsync()
        };
        var conflicts = await _conflicts.CheckAsync(code, termId, type, candidate);
        if (conflicts.Count > 0)
            throw new ApiException(StatusCodes.Status409Conflict, "exam_conflict", conflicts[0].Message,
                extra: new Dictionary<string, object?> { ["conflicts"] = conflicts.Select(ToDto).ToList() });
    }

    private async Task MarkTypeEditedAsync(string code, int termId, ExamType type)
    {
        var row = await _db.ExamPublications.FirstOrDefaultAsync(p => p.CollegeCode == code && p.TermID == termId && p.ExamType == type);
        if (row is null)
            _db.ExamPublications.Add(new ExamPublication { CollegeCode = code, TermID = termId, ExamType = type, Status = PublicationStatus.Draft });
        else if (row.Status == PublicationStatus.Published)
            row.Status = PublicationStatus.UnpublishedChanges;
    }

    // ---------- POST /api/college/exams/seats?type= (college.exams) ----------
    // Seat numbers "1", "2", "3"… per exam in the students' name order (Q21). Existing seats are kept;
    // a student without a seat gets the smallest free number.

    public async Task<SeatsResponse> AssignSeatsAsync(ExamType? type, SeatsRequest body)
    {
        var examType = RequireType(type);
        var code = _user.RequiredCollegeCode;
        var term = await _terms.GetCurrentAsync();
        var ids = (body.ExamIDs ?? new List<int>()).Distinct().ToList();
        if (ids.Count == 0)
            throw ApiException.Validation(new Dictionary<string, string> { ["examIDs"] = "Choose the exams." });

        var exams = await _db.Exams
            .Where(x => ids.Contains(x.ExamID) && x.ExamType == examType && x.Offering.TermID == term.TermID
                        && x.Offering.Course.CollegeCode == code)
            .Select(x => new { x.ExamID, x.OfferingID })
            .ToListAsync();
        if (exams.Count != ids.Count)
            throw ApiException.Validation(new Dictionary<string, string> { ["examIDs"] = $"Some exams are not {examType} exams of this term." });

        var assigned = 0;
        foreach (var exam in exams)
        {
            var students = await _db.Enrollments.AsNoTracking()
                .Where(e => e.OfferingID == exam.OfferingID)
                .OrderBy(e => e.Student.NameEn).ThenBy(e => e.EnrollmentID)
                .Select(e => e.EnrollmentID)
                .ToListAsync();
            var seats = await _db.ExamSeats.AsNoTracking().Where(s => s.ExamID == exam.ExamID).ToListAsync();
            var used = seats.Select(s => s.SeatNumber).ToHashSet();
            var seated = seats.Select(s => s.EnrollmentID).ToHashSet();

            var next = 1;
            foreach (var enrollmentId in students.Where(id => !seated.Contains(id)))
            {
                while (used.Contains(next.ToString())) next++;
                _db.ExamSeats.Add(new ExamSeat { ExamID = exam.ExamID, EnrollmentID = enrollmentId, SeatNumber = next.ToString() });
                used.Add(next.ToString());
                assigned++;
            }
        }
        await _db.SaveChangesAsync();
        return new SeatsResponse { AssignedCount = assigned };
    }

    // ---------- POST /api/college/exams/publish?type= (college.exams) ----------
    // 409 conflicts_exist while any conflict of the type remains.

    public async Task<PublishResponse> PublishAsync(ExamType? type)
    {
        var examType = RequireType(type);
        var code = _user.RequiredCollegeCode;
        var term = await _terms.GetCurrentAsync();

        var conflicts = await _conflicts.GetAsync(code, term.TermID, examType);
        if (conflicts.Count > 0)
            throw new ApiException(StatusCodes.Status409Conflict, "conflicts_exist",
                $"{conflicts.Count} conflicts must be fixed before publishing.",
                extra: new Dictionary<string, object?> { ["conflicts"] = conflicts.Select(ToDto).ToList() });

        var row = await _db.ExamPublications.FirstOrDefaultAsync(p => p.CollegeCode == code && p.TermID == term.TermID && p.ExamType == examType);
        if (row is null)
        {
            row = new ExamPublication { CollegeCode = code, TermID = term.TermID, ExamType = examType };
            _db.ExamPublications.Add(row);
        }
        row.Status = PublicationStatus.Published;
        row.PublishedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        return new PublishResponse { Status = row.Status, PublishedAt = row.PublishedAt };
    }
}
