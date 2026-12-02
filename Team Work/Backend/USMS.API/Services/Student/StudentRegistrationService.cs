using Microsoft.EntityFrameworkCore;
using USMS.API.Dtos.Students;
using USMS.API.Infrastructure;
using USMS.API.Services.Shared;
using USMS.Data;
using USMS.Data.Entities;
using USMS.Data.Enums;

namespace USMS.API.Services.Students;

// Course registration (9d, 9e; rules 9.1 and 14).
public class StudentRegistrationService
{
    private readonly UsmsDbContext _db;
    private readonly StudentContextService _students;
    private readonly TermService _terms;
    private readonly AcademicRecordService _records;
    private readonly CreditLimitService _creditLimits;
    private readonly RegistrationPeriodService _periods;
    private readonly SchedulePublicationService _schedules;

    public StudentRegistrationService(UsmsDbContext db, StudentContextService students, TermService terms,
        AcademicRecordService records, CreditLimitService creditLimits, RegistrationPeriodService periods,
        SchedulePublicationService schedules)
    {
        _db = db;
        _students = students;
        _terms = terms;
        _records = records;
        _creditLimits = creditLimits;
        _periods = periods;
        _schedules = schedules;
    }

    // ---------- Offerings of the current term (lecture, groups, seats, visibility data) ----------

    private class OfferingData
    {
        public int OfferingID { get; init; }
        public int CourseID { get; init; }
        public string CourseCode { get; init; } = null!;
        public string CourseName { get; init; } = null!;
        public byte CreditHours { get; init; }
        public AcademicLevel Level { get; init; }
        public ActivityType ActivityType { get; init; }
        public WeekDay LectureDay { get; init; }
        public TimeOnly LectureStart { get; init; }
        public string LectureRoomCode { get; init; } = null!;
        public string InstructorName { get; init; } = null!;
        public List<int> DepartmentIDs { get; init; } = new();
        public List<int> PrerequisiteIDs { get; init; } = new();
        public List<GroupData> Groups { get; init; } = new();
        public TimeOnly LectureEnd => AcademicRules.LectureEnd(LectureStart, CreditHours);
    }

    private class GroupData
    {
        public int GroupID { get; init; }
        public byte GroupNumber { get; init; }
        public GroupType GroupType { get; init; }
        public WeekDay Day { get; init; }
        public TimeOnly StartTime { get; init; }
        public string RoomCode { get; init; } = null!;
        public string TaName { get; init; } = null!;
        public short SeatCapacity { get; init; }
        public int Registered { get; init; }
        public int SeatsLeft => Math.Max(0, SeatCapacity - Registered);
        public TimeOnly EndTime => AcademicRules.GroupEnd(StartTime);
    }

    private Task<List<OfferingData>> LoadOfferingsAsync(string collegeCode, int termId)
        => _db.CourseOfferings.AsNoTracking()
            .Where(o => o.TermID == termId && o.Course.CollegeCode == collegeCode)
            .Select(o => new OfferingData
            {
                OfferingID = o.OfferingID,
                CourseID = o.CourseID,
                CourseCode = o.Course.Code,
                CourseName = o.Course.Name,
                CreditHours = o.Course.CreditHours,
                Level = o.Course.Level,
                ActivityType = o.Course.ActivityType,
                LectureDay = o.LectureDay,
                LectureStart = o.LectureStart,
                LectureRoomCode = o.LectureRoomCode,
                InstructorName = o.InstructorStaff.NameEn,
                DepartmentIDs = o.Course.DepartmentCourses.Select(d => d.DepartmentID).ToList(),
                PrerequisiteIDs = o.Course.Prerequisites.Select(p => p.PrerequisiteCourseID).ToList(),
                Groups = o.ClassGroups.OrderBy(g => g.GroupNumber).Select(g => new GroupData
                {
                    GroupID = g.GroupID,
                    GroupNumber = g.GroupNumber,
                    GroupType = g.GroupType,
                    Day = g.Day,
                    StartTime = g.StartTime,
                    RoomCode = g.RoomCode,
                    TaName = g.TAStaff.NameEn,
                    SeatCapacity = g.SeatCapacity,
                    Registered = g.Enrollments.Count()
                }).ToList()
            })
            .ToListAsync();

    // Visibility (rules 9.1, sections 3 and 9d):
    // level up to the student's level; years 1-2 see the Freshman/Sophomore courses of the college;
    // years 3-4 see the courses offered to their department plus the general courses;
    // offered this term; active course; not passed; prerequisites passed;
    // a course taken before can be taken again only when every earlier attempt is a published fail;
    // rule C4 (9w): the schedule of the course level is Published or UnpublishedChanges.
    private async Task<List<OfferingData>> VisibleOfferingsAsync(StudentInfo student, int termId,
        List<OfferingData> offerings, StudentAcademicRecord record)
    {
        var allowedLevels = AcademicRules.LevelsUpTo(student.Level);
        var publishedLevels = await _schedules.VisibleLevelsAsync(student.CollegeCode, termId);
        var generalDivision = AcademicRules.GeneralDivisionLevels.Contains(student.Level);

        var activeCourseIds = await _db.Courses.AsNoTracking()
            .Where(c => c.CollegeCode == student.CollegeCode && c.Status == EntityStatus.Active)
            .Select(c => c.CourseID)
            .ToListAsync();

        var earlierAttempts = await _db.Enrollments.AsNoTracking()
            .Where(e => e.StudentID == student.StudentID && e.Offering.TermID != termId)
            .Select(e => new { e.Offering.CourseID, e.Offering.ResultStatus })
            .ToListAsync();
        var blockedCourseIds = earlierAttempts
            .Where(a => a.ResultStatus != ResultStatus.Published)
            .Select(a => a.CourseID)
            .ToHashSet();

        var passed = record.PassedCourseIDs;

        return offerings.Where(o =>
            activeCourseIds.Contains(o.CourseID)
            && allowedLevels.Contains(o.Level)
            && publishedLevels.Contains(o.Level)
            && (generalDivision
                ? AcademicRules.GeneralDivisionLevels.Contains(o.Level)
                : o.DepartmentIDs.Count == 0 || (student.DepartmentID != null && o.DepartmentIDs.Contains(student.DepartmentID.Value)))
            && !passed.Contains(o.CourseID)
            && !blockedCourseIds.Contains(o.CourseID)
            && o.PrerequisiteIDs.All(passed.Contains)
        ).ToList();
    }

    // ---------- GET /api/student/registration ----------

    public async Task<RegistrationPageDto> GetPageAsync()
    {
        var student = await _students.GetAsync();
        var term = await _terms.GetCurrentAsync();
        var record = await _records.GetAsync(student.StudentID);
        var limit = await _creditLimits.GetAsync(student.CollegeCode, record.CumulativeGPA);
        var state = await _periods.GetAsync(student.CollegeCode, term.TermID);
        var enrollments = await _students.GetEnrollmentsAsync(student.StudentID, term.TermID);
        var offerings = await LoadOfferingsAsync(student.CollegeCode, term.TermID);
        var visible = await VisibleOfferingsAsync(student, term.TermID, offerings, record);

        // Every registered course is always in available[] (9e point 3).
        var registeredOfferingIds = enrollments.Select(e => e.OfferingID).ToHashSet();
        var shown = visible
            .Concat(offerings.Where(o => registeredOfferingIds.Contains(o.OfferingID)))
            .DistinctBy(o => o.OfferingID)
            .OrderBy(o => o.CourseCode)
            .ToList();

        return new RegistrationPageDto
        {
            Status = state.Status,
            OpensAt = state.OpensAt,
            ClosesAt = state.ClosesAt,
            CreditLimit = new CreditLimitDto { Max = limit.Max, BandLabel = limit.BandLabel },
            CumulativeGPA = record.CumulativeGPA,
            Level = student.Level,
            TotalRegisteredHours = enrollments.Sum(e => e.CreditHours),
            Student = new RegistrationStudentDto
            {
                LoginID = student.LoginID, NameEn = student.NameEn, DepartmentName = student.DepartmentName
            },
            Advisor = student.AdvisorName is null ? null : new AdvisorNameDto { Name = student.AdvisorName },
            Registered = enrollments.Select(e => new RegisteredCourseDto
            {
                EnrollmentID = e.EnrollmentID, OfferingID = e.OfferingID,
                CourseCode = e.CourseCode, CourseName = e.CourseName, CreditHours = e.CreditHours,
                GroupID = e.GroupID, GroupNumber = e.GroupNumber, GroupType = e.GroupType
            }).ToList(),
            Available = shown.Select(o =>
            {
                var enrollment = enrollments.FirstOrDefault(e => e.OfferingID == o.OfferingID);
                return new AvailableCourseDto
                {
                    OfferingID = o.OfferingID,
                    CourseCode = o.CourseCode,
                    CourseName = o.CourseName,
                    CreditHours = o.CreditHours,
                    Level = o.Level,
                    ActivityType = o.ActivityType,
                    Lecture = new LectureSlotDto
                    {
                        Day = o.LectureDay, StartTime = o.LectureStart, EndTime = o.LectureEnd,
                        RoomCode = o.LectureRoomCode, InstructorName = o.InstructorName
                    },
                    Groups = o.ActivityType == ActivityType.None
                        ? new List<GroupSlotDto>()
                        : o.Groups.Select(g => new GroupSlotDto
                        {
                            GroupID = g.GroupID, GroupNumber = g.GroupNumber, GroupType = g.GroupType,
                            Day = g.Day, StartTime = g.StartTime, EndTime = g.EndTime,
                            RoomCode = g.RoomCode, TaName = g.TaName, SeatsLeft = g.SeatsLeft
                        }).ToList(),
                    TimesFailed = record.TimesFailed(o.CourseID),
                    IsRegistered = enrollment is not null,
                    EnrollmentID = enrollment?.EnrollmentID
                };
            }).ToList()
        };
    }

    // ---------- POST /api/student/registration/enrollments ----------
    // Order of checks: permission (filter) → registration_closed → validation_error (offering)
    // → already_registered → validation_error (group) → credit_limit_exceeded → time_conflict → group_full.

    public async Task<AddEnrollmentResponse> AddAsync(AddEnrollmentRequest body)
    {
        var student = await _students.GetAsync();
        var term = await _terms.GetCurrentAsync();
        await EnsureOpenAsync(student, term.TermID);

        if (body.OfferingID is null)
            throw ApiException.Validation(new Dictionary<string, string> { ["offeringID"] = "Course is required." });

        var enrollments = await _students.GetEnrollmentsAsync(student.StudentID, term.TermID);
        var offerings = await LoadOfferingsAsync(student.CollegeCode, term.TermID);
        var offering = offerings.FirstOrDefault(o => o.OfferingID == body.OfferingID);
        if (offering is null)
            throw ApiException.Validation(new Dictionary<string, string>
            {
                ["offeringID"] = "This course is not offered this term."
            });

        if (enrollments.Any(e => e.OfferingID == offering.OfferingID || e.CourseID == offering.CourseID))
            throw new ApiException(StatusCodes.Status409Conflict, "already_registered",
                $"You are already registered in {offering.CourseCode}.");

        var record = await _records.GetAsync(student.StudentID);
        var visible = await VisibleOfferingsAsync(student, term.TermID, offerings, record);
        if (visible.All(o => o.OfferingID != offering.OfferingID))
            throw ApiException.Validation(new Dictionary<string, string>
            {
                ["offeringID"] = "This course is not available to you."
            });

        var group = ResolveGroup(offering, body.GroupID);

        var limit = await _creditLimits.GetAsync(student.CollegeCode, record.CumulativeGPA);
        var currentHours = enrollments.Sum(e => e.CreditHours);
        if (currentHours + offering.CreditHours > limit.Max)
            throw CreditLimitExceeded(currentHours, offering.CreditHours, limit.Max);

        var newMeetings = new List<(WeekDay Day, TimeOnly Start, TimeOnly End)>
        {
            (offering.LectureDay, offering.LectureStart, offering.LectureEnd)
        };
        if (group is not null) newMeetings.Add((group.Day, group.StartTime, group.EndTime));
        ThrowOnTimeConflict(offering.CourseCode, newMeetings, enrollments.SelectMany(e => e.Meetings()));

        if (group is not null && group.SeatsLeft <= 0)
            throw GroupFull(offering.CourseCode, group.GroupNumber);

        var enrollment = new Enrollment
        {
            StudentID = student.StudentID,
            OfferingID = offering.OfferingID,
            GroupID = group?.GroupID,
            RegisteredAt = DateTime.UtcNow
        };
        _db.Enrollments.Add(enrollment);
        await _db.SaveChangesAsync();

        return new AddEnrollmentResponse { EnrollmentID = enrollment.EnrollmentID };
    }

    // ---------- DELETE /api/student/registration/enrollments/{enrollmentID} ----------

    public async Task RemoveAsync(int enrollmentId)
    {
        var student = await _students.GetAsync();
        var term = await _terms.GetCurrentAsync();
        await EnsureOpenAsync(student, term.TermID);

        var enrollment = await _db.Enrollments
            .FirstOrDefaultAsync(e => e.EnrollmentID == enrollmentId
                                      && e.StudentID == student.StudentID
                                      && e.Offering.TermID == term.TermID)
            ?? throw ApiException.NotFound("Registered course not found.");

        // Attendance, exam seats and grade corrections reference the enrollment (Restrict).
        var hasRecords = await _db.Attendances.AnyAsync(a => a.EnrollmentID == enrollmentId)
                         || await _db.ExamSeats.AnyAsync(s => s.EnrollmentID == enrollmentId)
                         || await _db.GradeCorrections.AnyAsync(c => c.EnrollmentID == enrollmentId);
        if (hasRecords)
            throw new ApiException(StatusCodes.Status409Conflict, ErrorCodes.Conflict,
                "This course already has attendance or exam records and cannot be removed.");

        _db.Enrollments.Remove(enrollment);
        await _db.SaveChangesAsync();
    }

    // ---------- PUT /api/student/registration/enrollments/{enrollmentID}/group ----------
    // No credit check (the hours do not change); does not touch the saved form (9e point 2).

    public async Task ChangeGroupAsync(int enrollmentId, ChangeGroupRequest body)
    {
        var student = await _students.GetAsync();
        var term = await _terms.GetCurrentAsync();
        await EnsureOpenAsync(student, term.TermID);

        var enrollments = await _students.GetEnrollmentsAsync(student.StudentID, term.TermID);
        var current = enrollments.FirstOrDefault(e => e.EnrollmentID == enrollmentId)
                      ?? throw ApiException.NotFound("Registered course not found.");

        var offerings = await LoadOfferingsAsync(student.CollegeCode, term.TermID);
        var offering = offerings.First(o => o.OfferingID == current.OfferingID);

        if (offering.ActivityType == ActivityType.None || offering.Groups.Count == 0)
            throw ApiException.Validation(new Dictionary<string, string> { ["groupID"] = "This course has no groups." });

        var group = ResolveGroup(offering, body.GroupID)!;
        if (group.GroupID == current.GroupID) return; // same group: nothing to change

        var others = enrollments.Where(e => e.EnrollmentID != enrollmentId).SelectMany(e => e.Meetings());
        ThrowOnTimeConflict(offering.CourseCode, new[] { (group.Day, group.StartTime, group.EndTime) }, others);

        if (group.SeatsLeft <= 0)
            throw GroupFull(offering.CourseCode, group.GroupNumber);

        var entity = await _db.Enrollments.FirstAsync(e => e.EnrollmentID == enrollmentId);
        entity.GroupID = group.GroupID;
        await _db.SaveChangesAsync();
    }

    // ---------- POST /api/student/registration/save ----------
    // Creates or updates the RegistrationForm of the current term. Saving sets the decision back
    // to AwaitingSignature and clears AdvisorNote and DecidedAt (as the advisor's Undo, rules 14).

    public async Task<SaveRegistrationResponse> SaveAsync()
    {
        var student = await _students.GetAsync();
        var term = await _terms.GetCurrentAsync();
        await EnsureOpenAsync(student, term.TermID);

        var record = await _records.GetAsync(student.StudentID);
        var limit = await _creditLimits.GetAsync(student.CollegeCode, record.CumulativeGPA);
        var enrollments = await _students.GetEnrollmentsAsync(student.StudentID, term.TermID);
        var currentHours = enrollments.Sum(e => e.CreditHours);
        if (currentHours > limit.Max)
            throw CreditLimitExceeded(currentHours, 0, limit.Max);

        var form = await _db.RegistrationForms
            .FirstOrDefaultAsync(f => f.StudentID == student.StudentID && f.TermID == term.TermID);
        if (form is null)
        {
            form = new RegistrationForm { StudentID = student.StudentID, TermID = term.TermID };
            _db.RegistrationForms.Add(form);
        }

        form.SavedAt = DateTime.UtcNow;
        form.AdvisorStaffID = student.AdvisorStaffID;
        form.Decision = AdvisorDecision.AwaitingSignature;
        form.AdvisorNote = null;
        form.DecidedAt = null;
        await _db.SaveChangesAsync();

        return new SaveRegistrationResponse { SavedAt = form.SavedAt, Decision = form.Decision };
    }

    // ---------- GET /api/student/registration-form ----------

    public async Task<RegistrationFormDto> GetFormAsync()
        => await BuildFormAsync(await _students.GetAsync(), null);

    // Also used by the advisor's review pop-up (9j); there "advisor" is the signed-in instructor.
    public async Task<RegistrationFormDto> BuildFormAsync(StudentInfo student, AdvisorContactDto? advisorOverride)
    {
        var term = await _terms.GetCurrentAsync();
        var record = await _records.GetAsync(student.StudentID);
        var limit = await _creditLimits.GetAsync(student.CollegeCode, record.CumulativeGPA);
        var enrollments = await _students.GetEnrollmentsAsync(student.StudentID, term.TermID);
        var form = await _db.RegistrationForms.AsNoTracking()
            .FirstOrDefaultAsync(f => f.StudentID == student.StudentID && f.TermID == term.TermID);

        return new RegistrationFormDto
        {
            Student = new RegistrationFormStudentDto
            {
                StudentID = student.StudentID,
                LoginID = student.LoginID,
                NameEn = student.NameEn,
                Level = student.Level,
                CollegeNameEn = student.CollegeNameEn,
                DepartmentName = student.DepartmentName,
                // Head of Department only when the student has a department.
                HeadOfDepartmentName = student.DepartmentID is null ? null : student.HeadOfDepartmentName
            },
            Advisor = advisorOverride ?? (student.AdvisorName is null
                ? null
                : new AdvisorContactDto { Name = student.AdvisorName, Email = student.AdvisorEmail ?? "" }),
            CumulativeGPA = record.CumulativeGPA,
            AllowedHours = limit.Max,
            RegisteredHours = enrollments.Sum(e => e.CreditHours),
            Courses = enrollments.Select(e => new RegistrationFormCourseDto
            {
                CourseCode = e.CourseCode,
                CourseName = e.CourseName,
                CreditHours = e.CreditHours,
                Lecture = new TimeSlotDto { Day = e.LectureDay, StartTime = e.LectureStart, EndTime = e.LectureEnd },
                Group = e.GroupID is null ? null : new FormGroupDto
                {
                    GroupNumber = e.GroupNumber!.Value,
                    GroupType = e.GroupType!.Value,
                    Day = e.GroupDay!.Value,
                    StartTime = e.GroupStart!.Value,
                    EndTime = AcademicRules.GroupEnd(e.GroupStart.Value)
                }
            }).ToList(),
            Decision = form?.Decision,
            AdvisorNote = form?.AdvisorNote,
            SavedAt = form?.SavedAt,
            DecidedAt = form?.DecidedAt
        };
    }

    // ---------- Helpers ----------

    private async Task EnsureOpenAsync(StudentInfo student, int termId)
    {
        var state = await _periods.GetAsync(student.CollegeCode, termId);
        if (!state.IsOpen)
            throw new ApiException(StatusCodes.Status403Forbidden, "registration_closed", "Registration is closed.");
    }

    // groupID is required when the course has groups and must belong to the offering;
    // a course without groups takes no groupID.
    private static GroupData? ResolveGroup(OfferingData offering, int? groupId)
    {
        var hasGroups = offering.ActivityType != ActivityType.None && offering.Groups.Count > 0;
        if (!hasGroups)
        {
            if (groupId is not null)
                throw ApiException.Validation(new Dictionary<string, string> { ["groupID"] = "This course has no groups." });
            return null;
        }

        if (groupId is null)
            throw ApiException.Validation(new Dictionary<string, string> { ["groupID"] = "Please choose a group." });

        return offering.Groups.FirstOrDefault(g => g.GroupID == groupId)
               ?? throw ApiException.Validation(new Dictionary<string, string>
               {
                   ["groupID"] = "This group does not belong to the course."
               });
    }

    private static ApiException CreditLimitExceeded(int currentHours, int courseHours, int maxHours)
        => new(StatusCodes.Status409Conflict, "credit_limit_exceeded",
            $"This exceeds your credit limit of {maxHours} hours.",
            extra: new Dictionary<string, object?>
            {
                ["currentHours"] = currentHours,
                ["courseHours"] = courseHours,
                ["maxHours"] = maxHours
            });

    private static ApiException GroupFull(string courseCode, byte groupNumber)
        => new(StatusCodes.Status409Conflict, "group_full", $"Group {groupNumber} of {courseCode} is full.");

    // 409 time_conflict with conflicts: [{ type: "time", first, second, day, from, to }] (9d).
    private static void ThrowOnTimeConflict(string newCourseCode,
        IEnumerable<(WeekDay Day, TimeOnly Start, TimeOnly End)> newMeetings, IEnumerable<Meeting> registered)
    {
        var registeredList = registered.ToList();
        var conflicts = new List<object>();
        foreach (var n in newMeetings)
        {
            foreach (var r in registeredList.Where(r => r.Day == n.Day && n.Start < r.EndTime && r.StartTime < n.End))
            {
                conflicts.Add(new Dictionary<string, object?>
                {
                    ["type"] = "time",
                    ["first"] = newCourseCode,
                    ["second"] = r.CourseCode,
                    ["day"] = n.Day.ToString(),
                    ["from"] = (n.Start > r.StartTime ? n.Start : r.StartTime).ToString("HH:mm:ss"),
                    ["to"] = (n.End < r.EndTime ? n.End : r.EndTime).ToString("HH:mm:ss")
                });
            }
        }

        if (conflicts.Count > 0)
            throw new ApiException(StatusCodes.Status409Conflict, "time_conflict",
                "This course conflicts with a course you already registered.",
                extra: new Dictionary<string, object?> { ["conflicts"] = conflicts });
    }
}
