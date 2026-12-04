using Microsoft.EntityFrameworkCore;
using USMS.API.Dtos.Instructors;
using USMS.API.Dtos.Students;
using USMS.API.Infrastructure;
using USMS.API.Services.Shared;
using USMS.Data;
using USMS.Data.Enums;

namespace USMS.API.Services.Instructors;

// Dashboard (9i), My Courses, Course details and Schedule (9l).
public class InstructorPagesService
{
    private static readonly PublicationStatus[] VisibleExamStatuses =
        { PublicationStatus.Published, PublicationStatus.UnpublishedChanges };

    private readonly UsmsDbContext _db;
    private readonly InstructorContextService _instructors;
    private readonly InstructorAdvisingService _advising;
    private readonly TermService _terms;
    private readonly AcademicRecordService _records;
    private readonly AttendanceService _attendance;
    private readonly DeprivationService _deprivation;

    public InstructorPagesService(UsmsDbContext db, InstructorContextService instructors,
        InstructorAdvisingService advising, TermService terms, AcademicRecordService records,
        AttendanceService attendance, DeprivationService deprivation)
    {
        _deprivation = deprivation;
        _db = db;
        _instructors = instructors;
        _advising = advising;
        _terms = terms;
        _records = records;
        _attendance = attendance;
    }

    private static TermLabelDto Label(USMS.Data.Entities.AcademicTerm t)
        => new() { AcademicYear = t.AcademicYear, TermName = t.TermName };

    // ---------- GET /api/instructor/dashboard (9i) ----------

    public async Task<InstructorDashboardDto> GetDashboardAsync()
    {
        var instructor = await _instructors.GetAsync();
        var term = await _terms.GetCurrentAsync();
        var offerings = await _instructors.GetOfferingsAsync(instructor.StaffID, term.TermID);
        var advisees = await _advising.GetSummariesAsync(instructor.StaffID, term.TermID);

        var now = CairoTime.Now;
        var nowTime = TimeOnly.FromDateTime(now);
        var today = AcademicRules.ToWeekDay(now.DayOfWeek);

        // Lectures of today that have not finished, sorted by start time.
        var todayLectures = offerings
            .Where(o => today is not null && o.LectureDay == today && o.LectureEnd > nowTime)
            .OrderBy(o => o.LectureStart)
            .ToList();

        // Empty marks of the Draft offerings: the components the course uses, except the Final.
        var drafts = offerings.Where(o => o.ResultStatus == ResultStatus.Draft)
            .ToDictionary(o => o.OfferingID, o => AcademicRules.GetMarkLimits(o.CourseName, o.ActivityType));
        var draftIds = drafts.Keys.ToList();
        var pending = (await _db.Enrollments.AsNoTracking()
            .Where(e => draftIds.Contains(e.OfferingID))
            .Select(e => new { e.OfferingID, e.AttendanceMark, e.PracticalMark, e.MidtermMark, e.OralMark, e.FinalMark })
            .ToListAsync())
            .Select(e => new
            {
                e.OfferingID,
                Empty = new MarkSheet(drafts[e.OfferingID],
                    new MarkValues(e.AttendanceMark, e.PracticalMark, e.MidtermMark, e.OralMark, e.FinalMark), false)
                    .MissingCount(exceptFinal: true)
            })
            .ToList();

        // Pulse over the advisees: attendance below 80 (only with recorded sessions),
        // cumulative GPA below 2.50 (only with a published result), no saved form this term.
        var lowAttendance = advisees.Where(a => a.AttendancePercent is not null && a.AttendancePercent < AcademicRules.LowAttendancePercent)
            .Select(a => a.StudentID).ToHashSet();
        var lowGpa = advisees.Count(a => a.Record.CumulativeGPA is not null && a.Record.CumulativeGPA < AcademicRules.LowGpa);
        var notRegistered = advisees.Where(a => !a.Registered).Select(a => a.StudentID).ToHashSet();

        var exams = await GetUpcomingExamsAsync(instructor.CollegeCode, term.TermID, offerings);

        var next = offerings
            .Where(o => today is not null && o.LectureDay == today && o.LectureStart > nowTime)
            .OrderBy(o => o.LectureStart)
            .FirstOrDefault();

        return new InstructorDashboardDto
        {
            Instructor = new DashboardInstructorDto
            {
                NameEn = instructor.NameEn, AcademicRank = instructor.AcademicRank,
                DepartmentName = instructor.DepartmentName,
                CollegeCode = instructor.CollegeCode, CollegeNameEn = instructor.CollegeNameEn
            },
            Term = Label(term),
            Today = todayLectures.Select(o => new TodayLectureDto
            {
                StartTime = o.LectureStart, EndTime = o.LectureEnd,
                CourseCode = o.CourseCode, CourseName = o.CourseName, Level = o.Level,
                RoomCode = o.LectureRoomCode, StudentCount = o.EnrolledCount,
                IsNow = o.LectureStart <= nowTime && nowTime < o.LectureEnd
            }).ToList(),
            Metrics = new InstructorMetricsDto
            {
                ActiveCourses = offerings.Select(o => new CourseCodeDto { CourseCode = o.CourseCode }).ToList(),
                AdviseeCount = advisees.Count,
                FollowUpCount = lowAttendance.Union(notRegistered).Count(), // each advisee once
                PendingGradeEntries = pending.Sum(p => p.Empty),
                PendingGradeCourses = pending.Where(p => p.Empty > 0).Select(p => p.OfferingID).Distinct().Count(),
                NextLecture = next is null ? null : new NextLectureDto
                {
                    StartTime = next.LectureStart, CourseName = next.CourseName, RoomCode = next.LectureRoomCode
                }
            },
            Pulse = new PulseDto
            {
                LowAttendanceCount = lowAttendance.Count,
                LowGpaCount = lowGpa,
                NotRegisteredCount = notRegistered.Count
            },
            UpcomingExams = exams
        };
    }

    // Exams of the instructor's offerings that are not completed, from exam schedules that are
    // Published or UnpublishedChanges for the college, the term and the exam type (9i, 9w C4).
    private async Task<List<UpcomingExamDto>> GetUpcomingExamsAsync(string collegeCode, int termId, List<OfferingInfo> offerings)
    {
        var visibleTypes = await _db.ExamPublications.AsNoTracking()
            .Where(p => p.CollegeCode == collegeCode && p.TermID == termId && VisibleExamStatuses.Contains(p.Status))
            .Select(p => p.ExamType)
            .ToListAsync();
        var ids = offerings.Select(o => o.OfferingID).ToList();

        var rows = await _db.Exams.AsNoTracking()
            .Where(x => ids.Contains(x.OfferingID) && visibleTypes.Contains(x.ExamType))
            .Select(x => new { x.ExamType, x.ExamDate, x.StartTime, x.EndTime, x.RoomCode, x.OfferingID })
            .ToListAsync();

        var now = CairoTime.Now;
        return rows
            .Where(x => x.ExamDate.ToDateTime(x.EndTime) > now)
            .OrderBy(x => x.ExamDate).ThenBy(x => x.StartTime)
            .Select(x =>
            {
                var o = offerings.First(o => o.OfferingID == x.OfferingID);
                return new UpcomingExamDto
                {
                    ExamType = x.ExamType, ExamDate = x.ExamDate, StartTime = x.StartTime, EndTime = x.EndTime,
                    RoomCode = x.RoomCode, CourseCode = o.CourseCode, CourseName = o.CourseName, Level = o.Level
                };
            }).ToList();
    }

    // ---------- GET /api/instructor/courses (9l) ----------

    public async Task<InstructorCoursesDto> GetCoursesAsync()
    {
        var instructor = await _instructors.GetAsync();
        var term = await _terms.GetCurrentAsync();
        var offerings = await _instructors.GetOfferingsAsync(instructor.StaffID, term.TermID);
        var totals = await OfferingTotalsAsync(offerings.Select(o => o.OfferingID).ToList());

        return new InstructorCoursesDto
        {
            Term = Label(term),
            Courses = offerings.Select(o => new InstructorCourseCardDto
            {
                OfferingID = o.OfferingID,
                CourseCode = o.CourseCode,
                CourseName = o.CourseName,
                CreditHours = o.CreditHours,
                Level = o.Level,
                DepartmentName = o.DepartmentName,
                EnrolledCount = o.EnrolledCount,
                AttendancePercent = totals[o.OfferingID].Total == 0 ? null : totals[o.OfferingID].Percent,
                Lecture = new LectureRoomSlotDto
                {
                    Day = o.LectureDay, StartTime = o.LectureStart, EndTime = o.LectureEnd, RoomCode = o.LectureRoomCode
                },
                GroupType = o.GroupType,
                GroupCount = o.Groups.Count,
                AssistantName = o.Groups.FirstOrDefault()?.TaName
            }).ToList()
        };
    }

    // Attended over recorded records of the whole offering (lecture and groups).
    private async Task<Dictionary<int, AttendanceTotals>> OfferingTotalsAsync(List<int> offeringIds)
    {
        var rows = await _db.Attendances.AsNoTracking()
            .Where(a => offeringIds.Contains(a.Enrollment.OfferingID))
            .Select(a => new { a.Enrollment.OfferingID, a.Status })
            .ToListAsync();
        var result = offeringIds.ToDictionary(id => id, _ => new AttendanceTotals());
        foreach (var r in rows) result[r.OfferingID].Add(r.Status);
        return result;
    }

    // ---------- GET /api/instructor/courses/{offeringID} (9l) ----------
    // The offering must be taught by the instructor in the current term (404 not_found otherwise).

    public async Task<CourseDetailsDto> GetCourseAsync(int offeringId)
    {
        var instructor = await _instructors.GetAsync();
        var term = await _terms.GetCurrentAsync();
        var o = await _instructors.GetOfferingAsync(instructor.StaffID, offeringId);
        if (o.TermID != term.TermID) throw ApiException.NotFound("Course not found.");

        var students = await _db.Enrollments.AsNoTracking()
            .Where(e => e.OfferingID == offeringId)
            .Select(e => new
            {
                e.EnrollmentID, e.StudentID, e.Student.UserAccount!.LoginID, e.Student.NameEn, e.Student.Level,
                DepartmentName = e.Student.Department != null ? e.Student.Department.Name : null,
                GroupNumber = e.Group != null ? (byte?)e.Group.GroupNumber : null
            })
            .OrderBy(e => e.NameEn)
            .ToListAsync();

        var records = await _records.GetManyAsync(students.Select(s => s.StudentID).ToList());
        var totals = await _attendance.ByEnrollmentAsync(students.Select(s => s.EnrollmentID).ToList());
        var deprived = await _deprivation.DeprivedAsync(students.Select(s => s.EnrollmentID).ToList());

        return new CourseDetailsDto
        {
            Term = Label(term),
            Course = new CourseHeaderDto
            {
                OfferingID = o.OfferingID, CourseCode = o.CourseCode, CourseName = o.CourseName,
                CreditHours = o.CreditHours, Level = o.Level, DepartmentName = o.DepartmentName
            },
            Lecture = new LectureSlotDto
            {
                Day = o.LectureDay, StartTime = o.LectureStart, EndTime = o.LectureEnd,
                RoomCode = o.LectureRoomCode, InstructorName = instructor.NameEn
            },
            GroupType = o.GroupType,
            Groups = o.Groups.Select(g => new CourseGroupDto
            {
                GroupNumber = g.GroupNumber, Day = g.Day, StartTime = g.StartTime, EndTime = g.EndTime,
                RoomCode = g.RoomCode, AssistantName = g.TaName, StudentCount = g.StudentCount
            }).ToList(),
            EnrolledCount = students.Count,
            Students = students.Select(s =>
            {
                var t = totals[s.EnrollmentID];
                return new CourseStudentDto
                {
                    StudentID = s.StudentID, LoginID = s.LoginID, NameEn = s.NameEn, Level = s.Level,
                    DepartmentName = s.DepartmentName, GroupNumber = s.GroupNumber,
                    CumulativeGPA = records[s.StudentID].CumulativeGPA,
                    AttendancePercent = t.Total == 0 ? null : t.Percent,
                    AttendanceStatus = AcademicRules.AttendanceStatus(t.Percent, t.Total, instructor.AttendanceWarningPct),
                    Deprived = deprived.Contains(s.EnrollmentID)
                };
            }).ToList()
        };
    }

    // ---------- GET /api/instructor/schedule (9l) ----------

    public async Task<InstructorScheduleDto> GetScheduleAsync()
    {
        var instructor = await _instructors.GetAsync();
        var term = await _terms.GetCurrentAsync();
        var offerings = await _instructors.GetOfferingsAsync(instructor.StaffID, term.TermID);

        return new InstructorScheduleDto
        {
            Term = Label(term),
            Instructor = new ScheduleInstructorDto
            {
                NameEn = instructor.NameEn, LoginID = instructor.LoginID,
                DepartmentName = instructor.DepartmentName, AcademicRank = instructor.AcademicRank
            },
            Lectures = offerings
                .OrderBy(o => o.LectureDay).ThenBy(o => o.LectureStart)
                .Select(o => new ScheduleLectureDto
                {
                    OfferingID = o.OfferingID, CourseCode = o.CourseCode, CourseName = o.CourseName, Level = o.Level,
                    Day = o.LectureDay, StartTime = o.LectureStart, EndTime = o.LectureEnd, RoomCode = o.LectureRoomCode
                }).ToList()
        };
    }
}
