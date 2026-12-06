using Microsoft.EntityFrameworkCore;
using USMS.API.Dtos.Colleges;
using USMS.API.Dtos.Students;
using USMS.API.Infrastructure;
using USMS.API.Services.Shared;
using USMS.Data;
using USMS.Data.Entities;
using USMS.Data.Enums;

namespace USMS.API.Services.Colleges;

// Lecture schedule of the current term (9r, Q15, Q16, Q17). Every change is saved at once (Q15).
// Lecture end = start + credit hours; group end = start + 2 hours.
// An edit of a Published level sets UnpublishedChanges; a Draft level stays Draft.
public class CollegeScheduleService
{
    private readonly UsmsDbContext _db;
    private readonly ICurrentUser _user;
    private readonly TermService _terms;
    private readonly ClassSessionGenerator _sessions;

    public CollegeScheduleService(UsmsDbContext db, ICurrentUser user, TermService terms, ClassSessionGenerator sessions)
    {
        _db = db;
        _user = user;
        _terms = terms;
        _sessions = sessions;
    }

    // One lecture or group of the college this term, as the conflict check sees it.
    private class Booking
    {
        public int OfferingID { get; init; }
        public int? GroupID { get; init; }
        public string Kind { get; init; } = null!;          // Lecture / Section / Lab
        public string CourseCode { get; init; } = null!;
        public AcademicLevel Level { get; init; }
        public List<int> DepartmentIDs { get; init; } = new();   // empty = general course
        public byte? GroupNumber { get; init; }
        public WeekDay Day { get; init; }
        public TimeOnly Start { get; init; }
        public TimeOnly End { get; init; }
        public string RoomCode { get; init; } = null!;
        public int StaffID { get; init; }
        public string StaffName { get; init; } = null!;
    }

    private async Task<List<Booking>> BookingsAsync(string code, int termId)
    {
        var offerings = await _db.CourseOfferings.AsNoTracking()
            .Where(o => o.TermID == termId && o.Course.CollegeCode == code)
            .Select(o => new
            {
                o.OfferingID, o.Course.Code, o.Course.Level, o.Course.CreditHours, o.LectureDay, o.LectureStart,
                o.LectureRoomCode, o.InstructorStaffID, Instructor = o.InstructorStaff.NameEn,
                DepartmentIDs = o.Course.DepartmentCourses.Select(d => d.DepartmentID).ToList(),
                Groups = o.ClassGroups.Select(g => new
                {
                    g.GroupID, g.GroupType, g.GroupNumber, g.Day, g.StartTime, g.RoomCode, g.TAStaffID, Ta = g.TAStaff.NameEn
                }).ToList()
            })
            .ToListAsync();

        var list = new List<Booking>();
        foreach (var o in offerings)
        {
            list.Add(new Booking
            {
                OfferingID = o.OfferingID, Kind = "Lecture", CourseCode = o.Code, Level = o.Level,
                DepartmentIDs = o.DepartmentIDs, Day = o.LectureDay,
                Start = o.LectureStart, End = AcademicRules.LectureEnd(o.LectureStart, o.CreditHours),
                RoomCode = o.LectureRoomCode, StaffID = o.InstructorStaffID, StaffName = o.Instructor
            });
            list.AddRange(o.Groups.Select(g => new Booking
            {
                OfferingID = o.OfferingID, GroupID = g.GroupID, Kind = g.GroupType.ToString(), CourseCode = o.Code,
                Level = o.Level, DepartmentIDs = o.DepartmentIDs, GroupNumber = g.GroupNumber, Day = g.Day, Start = g.StartTime,
                End = AcademicRules.GroupEnd(g.StartTime), RoomCode = g.RoomCode, StaffID = g.TAStaffID, StaffName = g.Ta
            }));
        }
        return list;
    }

    // ---------- GET /api/college/schedule?level= ----------

    public async Task<SchedulePageDto> GetAsync(AcademicLevel? level)
    {
        if (level is null)
            throw ApiException.Validation(new Dictionary<string, string> { ["level"] = "Choose a level." });

        var code = _user.RequiredCollegeCode;
        var term = await _terms.GetCurrentAsync();
        var statuses = await LevelStatusesAsync(code, term.TermID);

        var courses = await _db.Courses.AsNoTracking()
            .Where(c => c.CollegeCode == code && c.Level == level && c.Status == EntityStatus.Active)
            .OrderBy(c => c.Code)
            .Select(c => new
            {
                c.CourseID, c.Code, c.Name, c.CreditHours, c.ActivityType,
                DepartmentIDs = c.DepartmentCourses.OrderBy(d => d.DepartmentID).Select(d => d.DepartmentID).ToList()
            })
            .ToListAsync();
        var courseIds = courses.Select(c => c.CourseID).ToList();
        var offeringIds = await _db.CourseOfferings.AsNoTracking()
            .Where(o => o.TermID == term.TermID && courseIds.Contains(o.CourseID))
            .Select(o => new { o.CourseID, o.OfferingID })
            .ToListAsync();

        var result = new List<ScheduleCourseDto>();
        foreach (var c in courses)
        {
            var offeringId = offeringIds.FirstOrDefault(x => x.CourseID == c.CourseID)?.OfferingID;
            result.Add(new ScheduleCourseDto
            {
                CourseID = c.CourseID, CourseCode = c.Code, CourseName = c.Name, CreditHours = c.CreditHours,
                ActivityType = c.ActivityType,
                DepartmentIDs = c.DepartmentIDs,
                Offering = offeringId is null ? null : await OfferingDtoAsync(offeringId.Value)
            });
        }

        return new SchedulePageDto
        {
            Term = new TermLabelDto { AcademicYear = term.AcademicYear, TermName = term.TermName },
            Level = level.Value,
            Status = statuses[level.Value],
            LevelStatuses = Enum.GetValues<AcademicLevel>()
                .Select(l => new LevelStatusDto { Level = l, Status = statuses[l] }).ToList(),
            Courses = result,
            Bookings = (await BookingsAsync(code, term.TermID))
                .OrderBy(b => b.Day).ThenBy(b => b.Start)
                .Select(b => new BookingDto
                {
                    Kind = b.Kind, CourseCode = b.CourseCode, Level = b.Level, DepartmentIDs = b.DepartmentIDs,
                    GroupNumber = b.GroupNumber, Day = b.Day,
                    StartTime = b.Start, EndTime = b.End, RoomCode = b.RoomCode, StaffID = b.StaffID
                }).ToList()
        };
    }

    // A level with no SchedulePublication row is Draft.
    private async Task<Dictionary<AcademicLevel, PublicationStatus>> LevelStatusesAsync(string code, int termId)
    {
        var rows = await _db.SchedulePublications.AsNoTracking()
            .Where(p => p.CollegeCode == code && p.TermID == termId)
            .ToDictionaryAsync(p => p.Level, p => p.Status);
        return Enum.GetValues<AcademicLevel>().ToDictionary(l => l, l => rows.GetValueOrDefault(l, PublicationStatus.Draft));
    }

    private async Task<ScheduleOfferingDto> OfferingDtoAsync(int offeringId)
    {
        var o = await _db.CourseOfferings.AsNoTracking()
            .Where(x => x.OfferingID == offeringId)
            .Select(x => new
            {
                x.OfferingID, x.InstructorStaffID, Instructor = x.InstructorStaff.NameEn, x.LectureDay, x.LectureStart,
                x.Course.CreditHours, x.LectureRoomCode,
                Groups = x.ClassGroups.OrderBy(g => g.GroupNumber).Select(g => new
                {
                    g.GroupID, g.GroupNumber, g.GroupType, g.TAStaffID, Ta = g.TAStaff.NameEn, g.Day, g.StartTime,
                    g.RoomCode, g.SeatCapacity
                }).ToList()
            })
            .FirstAsync();

        return new ScheduleOfferingDto
        {
            OfferingID = o.OfferingID,
            InstructorStaffID = o.InstructorStaffID,
            InstructorName = o.Instructor,
            Day = o.LectureDay,
            StartTime = o.LectureStart,
            EndTime = AcademicRules.LectureEnd(o.LectureStart, o.CreditHours),
            RoomCode = o.LectureRoomCode,
            Groups = o.Groups.Select(g => new ScheduleGroupDto
            {
                GroupID = g.GroupID, GroupNumber = g.GroupNumber, GroupType = g.GroupType, TaStaffID = g.TAStaffID,
                TaName = g.Ta, Day = g.Day, StartTime = g.StartTime, EndTime = AcademicRules.GroupEnd(g.StartTime),
                RoomCode = g.RoomCode, SeatCapacity = g.SeatCapacity
            }).ToList()
        };
    }

    private async Task<ScheduleGroupDto> GroupDtoAsync(int groupId)
        => (await OfferingDtoAsync(await _db.ClassGroups.Where(g => g.GroupID == groupId).Select(g => g.OfferingID).FirstAsync()))
            .Groups.First(g => g.GroupID == groupId);

    // Term lock: once the Final exam schedule of the college for the term is Published or UnpublishedChanges,
    // no offering can be added, no group added or removed, and no lecture or group can change day, start time
    // or room (409 term_locked). Instructor, TA and seat capacity changes stay allowed.
    private async Task EnsureTermNotLockedAsync(string code, int termId)
    {
        var locked = await _db.ExamPublications.AnyAsync(p => p.CollegeCode == code && p.TermID == termId
                                                              && p.ExamType == ExamType.Final
                                                              && p.Status != PublicationStatus.Draft);
        if (locked)
            throw new ApiException(StatusCodes.Status409Conflict, "term_locked",
                "The final exam schedule of this term is published. Courses of this term can no longer be added, removed or rescheduled.");
    }

    // ---------- POST /api/college/schedule/offerings ----------

    public async Task<ScheduleOfferingDto> CreateOfferingAsync(OfferingSaveRequest body)
    {
        var code = _user.RequiredCollegeCode;
        var term = await _terms.GetCurrentAsync();
        await EnsureTermNotLockedAsync(code, term.TermID);

        var v = new FieldValidator();
        Course? course = null;
        if (body.CourseID is null) v.Add("courseID", "Choose a course.");
        else
        {
            course = await _db.Courses.Include(c => c.DepartmentCourses)
                .FirstOrDefaultAsync(c => c.CourseID == body.CourseID && c.CollegeCode == code);
            if (course is null) v.Add("courseID", "Choose a course of this college.");
            else if (course.Status != EntityStatus.Active) v.Add("courseID", "This course is inactive and cannot be offered.");
        }
        v.ThrowIfAny();

        if (await _db.CourseOfferings.AnyAsync(o => o.CourseID == course!.CourseID && o.TermID == term.TermID))
            throw new ApiException(StatusCodes.Status409Conflict, "already_offered",
                $"{course!.Code} is already offered this term.");

        var room = await ValidateLectureAsync(body, course!, code, v);
        v.ThrowIfAny();

        var end = AcademicRules.LectureEnd(body.LectureStart!.Value, course!.CreditHours);
        var conflicts = Check(await BookingsAsync(code, term.TermID), offeringId: 0, groupId: null,
            course.Code, course.Level, DepartmentIdsOf(course), "Lecture", null, body.LectureDay!.Value, body.LectureStart.Value, end,
            room.RoomCode, body.InstructorStaffID!.Value, StaffIsTa: false,
            needed: 0, roomCapacity: room.Capacity);
        ThrowIfConflicts(conflicts);

        var offering = new CourseOffering
        {
            CourseID = course.CourseID, TermID = term.TermID, InstructorStaffID = body.InstructorStaffID.Value,
            LectureDay = body.LectureDay.Value, LectureStart = body.LectureStart.Value,
            LectureRoomCode = room.RoomCode, ResultStatus = ResultStatus.Draft
        };
        _db.CourseOfferings.Add(offering);
        await MarkLevelEditedAsync(code, term.TermID, course.Level);
        await _db.SaveChangesAsync();

        return await OfferingDtoAsync(offering.OfferingID);
    }

    // ---------- PUT /api/college/schedule/offerings/{offeringID} ----------

    public async Task<ScheduleOfferingDto> UpdateOfferingAsync(int offeringId, OfferingSaveRequest body)
    {
        var code = _user.RequiredCollegeCode;
        var term = await _terms.GetCurrentAsync();
        var offering = await _db.CourseOfferings.Include(o => o.Course).ThenInclude(c => c.DepartmentCourses)
                           .FirstOrDefaultAsync(o => o.OfferingID == offeringId && o.TermID == term.TermID
                                                     && o.Course.CollegeCode == code)
                       ?? throw ApiException.NotFound("Offering not found.");

        var v = new FieldValidator();
        var room = await ValidateLectureAsync(body, offering.Course, code, v);
        v.ThrowIfAny();
        if (body.LectureDay != offering.LectureDay || body.LectureStart != offering.LectureStart || room.RoomCode != offering.LectureRoomCode)
            await EnsureTermNotLockedAsync(code, term.TermID);

        var enrolled = await _db.Enrollments.CountAsync(e => e.OfferingID == offeringId);
        var end = AcademicRules.LectureEnd(body.LectureStart!.Value, offering.Course.CreditHours);
        var conflicts = Check(await BookingsAsync(code, term.TermID), offeringId, groupId: null,
            offering.Course.Code, offering.Course.Level, DepartmentIdsOf(offering.Course), "Lecture", null, body.LectureDay!.Value, body.LectureStart.Value, end,
            room.RoomCode, body.InstructorStaffID!.Value, StaffIsTa: false, needed: enrolled, roomCapacity: room.Capacity);
        ThrowIfConflicts(conflicts);

        offering.InstructorStaffID = body.InstructorStaffID.Value;
        offering.LectureDay = body.LectureDay.Value;
        offering.LectureStart = body.LectureStart.Value;
        offering.LectureRoomCode = room.RoomCode;
        await MarkLevelEditedAsync(code, term.TermID, offering.Course.Level);
        await _db.SaveChangesAsync();

        return await OfferingDtoAsync(offeringId);
    }

    // Instructor: an active Instructor from one of the course's departments, or any active
    // Instructor of the college for a general course (rules 9.1). Room: a room of the college or a shared room.
    private async Task<Room> ValidateLectureAsync(OfferingSaveRequest body, Course course, string code, FieldValidator v)
    {
        if (body.LectureDay is null) v.Add("lectureDay", "Choose a day.");
        if (body.LectureStart is null) v.Add("lectureStart", "Choose a start time.");

        if (body.InstructorStaffID is null) v.Add("instructorStaffID", "Choose an instructor.");
        else
        {
            var departmentIds = course.DepartmentCourses.Select(d => d.DepartmentID).ToList();
            var ok = await _db.StaffMembers.AnyAsync(s => s.PersonID == body.InstructorStaffID
                                                          && s.StaffType == StaffType.Instructor && s.Status == EntityStatus.Active
                                                          && s.Department.CollegeCode == code
                                                          && (departmentIds.Count == 0 || departmentIds.Contains(s.DepartmentID)));
            if (!ok) v.Add("instructorStaffID", "Choose an active instructor of a department that offers this course.");
        }

        return await ValidateRoomAsync(body.LectureRoomCode, "lectureRoomCode", code, v);
    }

    private async Task<Room> ValidateRoomAsync(string? roomCode, string field, string code, FieldValidator v)
    {
        var rc = roomCode?.Trim();
        if (string.IsNullOrEmpty(rc))
        {
            v.Add(field, "Choose a room.");
            return new Room();
        }
        var room = await _db.Rooms.AsNoTracking().FirstOrDefaultAsync(r => r.RoomCode == rc && (r.CollegeCode == null || r.CollegeCode == code));
        if (room is null)
        {
            v.Add(field, "Choose a room of this college.");
            return new Room();
        }
        return room;
    }

    // ---------- POST /api/college/schedule/groups ----------

    public async Task<ScheduleGroupDto> CreateGroupAsync(GroupSaveRequest body)
    {
        var code = _user.RequiredCollegeCode;
        var term = await _terms.GetCurrentAsync();
        if (body.OfferingID is null)
            throw ApiException.Validation(new Dictionary<string, string> { ["offeringID"] = "Choose a course." });

        var offering = await _db.CourseOfferings.Include(o => o.Course).ThenInclude(c => c.DepartmentCourses)
                           .Include(o => o.ClassGroups)
                           .FirstOrDefaultAsync(o => o.OfferingID == body.OfferingID && o.TermID == term.TermID
                                                     && o.Course.CollegeCode == code)
                       ?? throw ApiException.NotFound("Offering not found.");
        await EnsureTermNotLockedAsync(code, term.TermID);
        var groupType = GroupTypeOf(offering.Course);

        var v = new FieldValidator();
        var room = await ValidateGroupAsync(body, code, v);
        v.ThrowIfAny();

        var number = (byte)(offering.ClassGroups.Count == 0 ? 1 : offering.ClassGroups.Max(g => g.GroupNumber) + 1);
        var conflicts = Check(await BookingsAsync(code, term.TermID), offering.OfferingID, groupId: 0,
            offering.Course.Code, offering.Course.Level, DepartmentIdsOf(offering.Course), groupType.ToString(), number, body.Day!.Value, body.StartTime!.Value,
            AcademicRules.GroupEnd(body.StartTime.Value), room.RoomCode, body.TaStaffID!.Value, StaffIsTa: true,
            needed: body.SeatCapacity!.Value, roomCapacity: room.Capacity);
        ThrowIfConflicts(conflicts);

        var group = new ClassGroup
        {
            OfferingID = offering.OfferingID, GroupNumber = number, GroupType = groupType, TAStaffID = body.TaStaffID.Value,
            Day = body.Day.Value, StartTime = body.StartTime.Value, RoomCode = room.RoomCode, SeatCapacity = body.SeatCapacity.Value
        };
        _db.ClassGroups.Add(group);
        await MarkLevelEditedAsync(code, term.TermID, offering.Course.Level);
        await _db.SaveChangesAsync();

        return await GroupDtoAsync(group.GroupID);
    }

    // ---------- PUT /api/college/schedule/groups/{groupID} ----------

    public async Task<ScheduleGroupDto> UpdateGroupAsync(int groupId, GroupSaveRequest body)
    {
        var code = _user.RequiredCollegeCode;
        var term = await _terms.GetCurrentAsync();
        var group = await _db.ClassGroups.Include(g => g.Offering).ThenInclude(o => o.Course).ThenInclude(c => c.DepartmentCourses)
                        .FirstOrDefaultAsync(g => g.GroupID == groupId && g.Offering.TermID == term.TermID
                                                  && g.Offering.Course.CollegeCode == code)
                    ?? throw ApiException.NotFound("Group not found.");

        var v = new FieldValidator();
        var room = await ValidateGroupAsync(body, code, v);
        var students = await _db.Enrollments.CountAsync(e => e.GroupID == groupId);
        if (body.SeatCapacity is not null && body.SeatCapacity < students)
            v.Add("seatCapacity", $"{students} students already chose this group.");
        v.ThrowIfAny();
        if (body.Day != group.Day || body.StartTime != group.StartTime || room.RoomCode != group.RoomCode)
            await EnsureTermNotLockedAsync(code, term.TermID);

        var conflicts = Check(await BookingsAsync(code, term.TermID), group.OfferingID, groupId,
            group.Offering.Course.Code, group.Offering.Course.Level, DepartmentIdsOf(group.Offering.Course),
            group.GroupType.ToString(), group.GroupNumber,
            body.Day!.Value, body.StartTime!.Value, AcademicRules.GroupEnd(body.StartTime.Value), room.RoomCode,
            body.TaStaffID!.Value, StaffIsTa: true, needed: body.SeatCapacity!.Value, roomCapacity: room.Capacity);
        ThrowIfConflicts(conflicts);

        group.TAStaffID = body.TaStaffID.Value;
        group.Day = body.Day.Value;
        group.StartTime = body.StartTime.Value;
        group.RoomCode = room.RoomCode;
        group.SeatCapacity = body.SeatCapacity.Value;
        await MarkLevelEditedAsync(code, term.TermID, group.Offering.Course.Level);
        await _db.SaveChangesAsync();

        return await GroupDtoAsync(groupId);
    }

    // TA: an active teaching assistant of the college. Seat capacity above 0.
    private async Task<Room> ValidateGroupAsync(GroupSaveRequest body, string code, FieldValidator v)
    {
        if (body.Day is null) v.Add("day", "Choose a day.");
        if (body.StartTime is null) v.Add("startTime", "Choose a start time.");
        if (body.SeatCapacity is null || body.SeatCapacity < 1) v.Add("seatCapacity", "Seat capacity must be at least 1.");
        if (body.TaStaffID is null) v.Add("taStaffID", "Choose a teaching assistant.");
        else if (!await _db.StaffMembers.AnyAsync(s => s.PersonID == body.TaStaffID && s.StaffType == StaffType.TeachingAssistant
                                                       && s.Status == EntityStatus.Active && s.Department.CollegeCode == code))
            v.Add("taStaffID", "Choose an active teaching assistant of this college.");
        return await ValidateRoomAsync(body.RoomCode, "roomCode", code, v);
    }

    // The group type comes from the course; a course with activityType None has no groups.
    private static GroupType GroupTypeOf(Course course) => course.ActivityType switch
    {
        ActivityType.Section => GroupType.Section,
        ActivityType.Lab => GroupType.Lab,
        _ => throw new ApiException(StatusCodes.Status400BadRequest, "no_groups_for_course",
            $"{course.Code} is a lecture-only course and has no groups.")
    };

    // ---------- DELETE /api/college/schedule/groups/{groupID} ----------
    // 409 group_has_students when students chose the group (Q17). Its class sessions (no attendance
    // can exist without students) are removed with it.

    public async Task DeleteGroupAsync(int groupId)
    {
        var code = _user.RequiredCollegeCode;
        var term = await _terms.GetCurrentAsync();
        var group = await _db.ClassGroups.Include(g => g.Offering).ThenInclude(o => o.Course)
                        .FirstOrDefaultAsync(g => g.GroupID == groupId && g.Offering.TermID == term.TermID
                                                  && g.Offering.Course.CollegeCode == code)
                    ?? throw ApiException.NotFound("Group not found.");
        await EnsureTermNotLockedAsync(code, term.TermID);

        var students = await _db.Enrollments.CountAsync(e => e.GroupID == groupId);
        if (students > 0)
            throw new ApiException(StatusCodes.Status409Conflict, "group_has_students",
                $"{students} students already chose this group.");

        await using var tx = await _db.Database.BeginTransactionAsync();
        _db.ClassSessions.RemoveRange(await _db.ClassSessions.Where(s => s.GroupID == groupId).ToListAsync());
        _db.ClassGroups.Remove(group);
        await MarkLevelEditedAsync(code, term.TermID, group.Offering.Course.Level);
        await _db.SaveChangesAsync();
        await tx.CommitAsync();
    }

    // ---------- POST /api/college/schedule/publish?level= ----------
    // Sets Published and creates or updates the class sessions of the level's offerings
    // (future sessions without attendance follow the schedule; sessions with attendance are kept).

    public async Task<PublishResponse> PublishAsync(AcademicLevel? level)
    {
        if (level is null)
            throw ApiException.Validation(new Dictionary<string, string> { ["level"] = "Choose a level." });

        var code = _user.RequiredCollegeCode;
        var term = await _terms.GetCurrentAsync();

        var row = await _db.SchedulePublications
            .FirstOrDefaultAsync(p => p.CollegeCode == code && p.TermID == term.TermID && p.Level == level);
        if (row is null)
        {
            row = new SchedulePublication { CollegeCode = code, TermID = term.TermID, Level = level.Value };
            _db.SchedulePublications.Add(row);
        }
        row.Status = PublicationStatus.Published;
        row.PublishedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        var offeringIds = await _db.CourseOfferings
            .Where(o => o.TermID == term.TermID && o.Course.CollegeCode == code && o.Course.Level == level)
            .Select(o => o.OfferingID)
            .ToListAsync();
        foreach (var id in offeringIds)
            await _sessions.GenerateAsync(id, onlyEmptySeries: false);

        return new PublishResponse { Status = row.Status, PublishedAt = row.PublishedAt };
    }

    // An edit of a Published level sets UnpublishedChanges; Draft stays Draft (a missing row becomes Draft).
    private async Task MarkLevelEditedAsync(string code, int termId, AcademicLevel level)
    {
        var row = await _db.SchedulePublications
            .FirstOrDefaultAsync(p => p.CollegeCode == code && p.TermID == termId && p.Level == level);
        if (row is null)
            _db.SchedulePublications.Add(new SchedulePublication
            {
                CollegeCode = code, TermID = termId, Level = level, Status = PublicationStatus.Draft
            });
        else if (row.Status == PublicationStatus.Published)
            row.Status = PublicationStatus.UnpublishedChanges;
    }

    // ---------- Conflicts ----------
    // room: the same room at overlapping times; instructor / ta: the same person at overlapping times;
    // level: another course of the same level that a student could take with this one (one of the two is
    // general, or they share a department; its lecture; for a new lecture also its groups);
    // same course: a group against its own lecture (type "level", the students of the course);
    // capacity: more students than the room seats.

    private static List<Dictionary<string, object?>> Check(List<Booking> all, int offeringId, int? groupId,
        string courseCode, AcademicLevel level, IReadOnlyCollection<int> departmentIds, string kind, byte? groupNumber, WeekDay day, TimeOnly start, TimeOnly end,
        string roomCode, int staffId, bool StaffIsTa, int needed, short roomCapacity)
    {
        // Skip the item that is being changed.
        var others = all.Where(b => !(b.OfferingID == offeringId && b.GroupID == groupId)).ToList();
        var conflicts = new List<Dictionary<string, object?>>();
        var isLecture = groupId is null;

        foreach (var b in others.Where(b => b.Day == day && start < b.End && b.Start < end))
        {
            var from = start > b.Start ? start : b.Start;
            var to = end < b.End ? end : b.End;
            var when = $"on {day} {from:HH\\:mm}–{to:HH\\:mm}";
            var other = b.GroupNumber is null ? $"{b.CourseCode} {b.Kind}" : $"{b.CourseCode} {b.Kind} {b.GroupNumber}";

            if (b.RoomCode == roomCode)
                conflicts.Add(Conflict("room", courseCode, b.CourseCode, day, from, to,
                    $"{roomCode} is already booked for {other} {when}."));

            if (b.StaffID == staffId)
                conflicts.Add(Conflict(StaffIsTa ? "ta" : "instructor", courseCode, b.CourseCode, day, from, to,
                    $"{b.StaffName} already teaches {other} {when}."));

            if (b.OfferingID == offeringId)
            {
                // The same course: a group against its lecture, or the lecture against one of its groups.
                if (isLecture != (b.GroupID is null))
                    conflicts.Add(Conflict("level", courseCode, b.CourseCode, day, from, to,
                        $"This overlaps the {b.CourseCode} {b.Kind.ToLowerInvariant()} {when}."));
            }
            else if (b.Level == level && (isLecture || b.GroupID is null)
                     && AcademicRules.CanShareStudents(departmentIds, b.DepartmentIDs))
            {
                conflicts.Add(Conflict("level", courseCode, b.CourseCode, day, from, to,
                    $"{level} students have the {b.CourseCode} {b.Kind.ToLowerInvariant()} {when}."));
            }
        }

        if (needed > roomCapacity)
        {
            var what = isLecture ? $"{courseCode} Lecture" : $"{courseCode} {kind} {groupNumber}";
            conflicts.Add(Conflict("capacity", courseCode, null, day, start, end,
                $"{roomCode} seats {roomCapacity}, but {what} needs {needed} seats."));
        }

        return conflicts;
    }

    private static List<int> DepartmentIdsOf(Course course)
        => course.DepartmentCourses.Select(d => d.DepartmentID).ToList();

    private static Dictionary<string, object?> Conflict(string type, string first, string? second, WeekDay day,
        TimeOnly from, TimeOnly to, string message) => new()
    {
        ["type"] = type,
        ["first"] = first,
        ["second"] = second,
        ["day"] = day.ToString(),
        ["from"] = from.ToString("HH:mm:ss"),
        ["to"] = to.ToString("HH:mm:ss"),
        ["message"] = message
    };

    private static void ThrowIfConflicts(List<Dictionary<string, object?>> conflicts)
    {
        if (conflicts.Count > 0)
            throw new ApiException(StatusCodes.Status409Conflict, "schedule_conflict",
                (string)conflicts[0]["message"]!,
                extra: new Dictionary<string, object?> { ["conflicts"] = conflicts });
    }
}
