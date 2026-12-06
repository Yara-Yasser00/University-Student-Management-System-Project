using Microsoft.EntityFrameworkCore;
using USMS.API.Dtos.Instructors;
using USMS.API.Dtos.Students;
using USMS.API.Infrastructure;
using USMS.API.Services.Shared;
using USMS.Data;
using USMS.Data.Entities;
using USMS.Data.Enums;

namespace USMS.API.Services.Instructors;

// Attendance pages (9m). The instructor works on the offerings whose lecture he teaches:
// the lecture sessions and the sessions of every group of those offerings.
public class InstructorAttendanceService
{
    private const string Completed = "Completed", Current = "Current", Upcoming = "Upcoming";

    private readonly UsmsDbContext _db;
    private readonly InstructorContextService _instructors;
    private readonly TermService _terms;
    private readonly PermissionService _permissions;

    public InstructorAttendanceService(UsmsDbContext db, InstructorContextService instructors,
        TermService terms, PermissionService permissions)
    {
        _db = db;
        _instructors = instructors;
        _terms = terms;
        _permissions = permissions;
    }

    // ---------- GET /api/instructor/attendance/courses ----------

    public async Task<AttendanceCoursesDto> GetCoursesAsync()
    {
        var instructor = await _instructors.GetAsync();
        var term = await _terms.GetCurrentAsync();
        var offerings = await _instructors.GetOfferingsAsync(instructor.StaffID, term.TermID);

        return new AttendanceCoursesDto
        {
            Term = new TermLabelDto { AcademicYear = term.AcademicYear, TermName = term.TermName },
            Courses = offerings.Select(o => new AttendanceCourseDto
            {
                OfferingID = o.OfferingID, CourseCode = o.CourseCode, CourseName = o.CourseName, Level = o.Level,
                Lecture = new LectureRoomSlotDto
                {
                    Day = o.LectureDay, StartTime = o.LectureStart, EndTime = o.LectureEnd, RoomCode = o.LectureRoomCode
                },
                GroupType = o.GroupType,
                Groups = o.Groups.Select(g => new AttendanceGroupDto
                {
                    GroupID = g.GroupID, GroupNumber = g.GroupNumber, Day = g.Day,
                    StartTime = g.StartTime, EndTime = g.EndTime, RoomCode = g.RoomCode
                }).ToList(),
                ResultStatus = o.ResultStatus
            }).ToList()
        };
    }

    // ---------- GET /api/instructor/offerings/{offeringID}/sessions?groupID= ----------
    // No groupID = the lecture. 404 when the offering is not the instructor's or the group is not in it.

    public async Task<SessionListDto> GetSessionsAsync(int offeringId, int? groupId)
    {
        var instructor = await _instructors.GetAsync();
        var offering = await _instructors.GetOfferingAsync(instructor.StaffID, offeringId);
        if (groupId is not null && offering.Groups.All(g => g.GroupID != groupId))
            throw ApiException.NotFound("Group not found.");

        var sessions = await SeriesAsync(offeringId, groupId);
        var states = States(sessions);
        return new SessionListDto
        {
            Sessions = sessions.Select(s => new SessionItemDto
            {
                SessionID = s.SessionID, SessionNumber = s.SessionNumber, Date = s.SessionDate, State = states[s.SessionID]
            }).ToList()
        };
    }

    // ---------- GET /api/instructor/sessions/{sessionID}/roster ----------

    public async Task<RosterDto> GetRosterAsync(int sessionId)
    {
        var instructor = await _instructors.GetAsync();
        var session = await GetOwnSessionAsync(instructor.StaffID, sessionId);
        return await BuildRosterAsync(session);
    }

    // ---------- PUT /api/instructor/sessions/{sessionID}/attendance ----------
    // instructor.recordAttendance is checked by the controller filter.
    // Upcoming → 409 session_not_open; Completed needs instructor.editCompletedAttendance;
    // records must cover every student of the roster exactly once (400 validation_error).

    public async Task<RosterDto> SaveAsync(int sessionId, SaveAttendanceRequest body)
    {
        var instructor = await _instructors.GetAsync();
        var session = await GetOwnSessionAsync(instructor.StaffID, sessionId);

        var state = States(await SeriesAsync(session.OfferingID, session.GroupID))[session.SessionID];
        if (state == Upcoming)
            throw new ApiException(StatusCodes.Status409Conflict, "session_not_open", "This session has not started yet.");
        if (state == Completed)
            await _permissions.EnsureOnAsync("instructor.editCompletedAttendance");

        var roster = await RosterEnrollmentIdsAsync(session);
        var records = body.Records ?? new List<AttendanceRecordRequest>();
        var errors = new Dictionary<string, string>();

        for (var i = 0; i < records.Count; i++)
        {
            if (records[i].EnrollmentID is null || !roster.Contains(records[i].EnrollmentID!.Value))
                errors[$"records[{i}].enrollmentID"] = "This student is not in the roster of the session.";
            if (records[i].Status is null || !Enum.IsDefined(records[i].Status!.Value))
                errors[$"records[{i}].status"] = "Status must be Present, Late or Absent.";
        }

        var sent = records.Where(r => r.EnrollmentID is not null).Select(r => r.EnrollmentID!.Value).ToList();
        if (sent.Count != sent.Distinct().Count())
            errors["records"] = "A student appears more than once.";
        else if (errors.Count == 0 && !roster.All(sent.Contains))
            errors["records"] = "Every student of the roster must be marked.";

        if (errors.Count > 0) throw ApiException.Validation(errors);

        var existing = await _db.Attendances
            .Where(a => a.SessionID == sessionId)
            .ToDictionaryAsync(a => a.EnrollmentID);
        var now = DateTime.UtcNow;

        foreach (var r in records)
        {
            var enrollmentId = r.EnrollmentID!.Value;
            if (existing.TryGetValue(enrollmentId, out var row))
            {
                if (row.Status != r.Status!.Value)
                {
                    row.Status = r.Status.Value;
                    row.RecordedByStaffID = instructor.StaffID;
                    row.RecordedAt = now;
                }
            }
            else
            {
                _db.Attendances.Add(new Attendance
                {
                    SessionID = sessionId, EnrollmentID = enrollmentId, Status = r.Status!.Value,
                    RecordedByStaffID = instructor.StaffID, RecordedAt = now
                });
            }
        }
        await _db.SaveChangesAsync();

        return await BuildRosterAsync(session);
    }

    // ---------- Helpers ----------

    private Task<List<ClassSession>> SeriesAsync(int offeringId, int? groupId)
        => _db.ClassSessions.AsNoTracking()
            .Where(s => s.OfferingID == offeringId && s.GroupID == groupId)
            .OrderBy(s => s.SessionNumber)
            .ToListAsync();

    // State by session date in Cairo time: the latest session dated today or earlier is Current,
    // earlier ones are Completed, later ones are Upcoming (9m).
    private static Dictionary<int, string> States(List<ClassSession> series)
    {
        var today = CairoTime.Today;
        var current = series.Where(s => s.SessionDate <= today)
            .OrderByDescending(s => s.SessionDate).ThenByDescending(s => s.SessionNumber)
            .FirstOrDefault();

        return series.ToDictionary(s => s.SessionID, s =>
            s.SessionDate > today ? Upcoming : current is not null && s.SessionID == current.SessionID ? Current : Completed);
    }

    // The session must belong to an offering whose lecture the instructor teaches (404 otherwise).
    private async Task<ClassSession> GetOwnSessionAsync(int staffId, int sessionId)
        => await _db.ClassSessions.AsNoTracking()
               .Include(s => s.Group)
               .FirstOrDefaultAsync(s => s.SessionID == sessionId && s.Offering.InstructorStaffID == staffId)
           ?? throw ApiException.NotFound("Session not found.");

    // Lecture: every student of the offering. Section / Lab: only the students of that group.
    private async Task<HashSet<int>> RosterEnrollmentIdsAsync(ClassSession session)
        => (await _db.Enrollments.AsNoTracking()
                .Where(e => e.OfferingID == session.OfferingID && (session.GroupID == null || e.GroupID == session.GroupID))
                .Select(e => e.EnrollmentID)
                .ToListAsync())
            .ToHashSet();

    private async Task<RosterDto> BuildRosterAsync(ClassSession session)
    {
        var state = States(await SeriesAsync(session.OfferingID, session.GroupID))[session.SessionID];

        var students = await _db.Enrollments.AsNoTracking()
            .Where(e => e.OfferingID == session.OfferingID && (session.GroupID == null || e.GroupID == session.GroupID))
            .OrderBy(e => e.Student.NameEn)
            .Select(e => new RosterStudentDto
            {
                EnrollmentID = e.EnrollmentID,
                StudentID = e.StudentID,
                LoginID = e.Student.UserAccount!.LoginID,
                NameEn = e.Student.NameEn,
                GroupNumber = e.Group != null ? e.Group.GroupNumber : null,
                Status = e.Attendances.Where(a => a.SessionID == session.SessionID)
                    .Select(a => (AttendanceStatus?)a.Status).FirstOrDefault()
            })
            .ToListAsync();

        return new RosterDto
        {
            Session = new RosterSessionDto
            {
                SessionID = session.SessionID,
                SessionNumber = session.SessionNumber,
                Date = session.SessionDate,
                State = state,
                ActivityType = session.Group is null ? "Lecture" : session.Group.GroupType.ToString(),
                GroupNumber = session.Group?.GroupNumber
            },
            Students = students
        };
    }
}
