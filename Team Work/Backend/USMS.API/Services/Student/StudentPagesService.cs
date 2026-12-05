using Microsoft.EntityFrameworkCore;
using USMS.API.Dtos.Shared;
using USMS.API.Dtos.Students;
using USMS.API.Infrastructure;
using USMS.API.Services.Shared;
using USMS.Data;
using USMS.Data.Enums;

namespace USMS.API.Services.Students;

// Dashboard (9c), Schedule and Attendance (9f), Results and Exams (9g), Transcript (9h).
public class StudentPagesService
{
    private static readonly PublicationStatus[] VisibleExamStatuses =
        { PublicationStatus.Published, PublicationStatus.UnpublishedChanges };

    private readonly UsmsDbContext _db;
    private readonly StudentContextService _students;
    private readonly TermService _terms;
    private readonly AcademicRecordService _records;
    private readonly AttendanceService _attendance;
    private readonly SchedulePublicationService _schedules;
    private readonly DeprivationService _deprivation;
    private readonly PermissionService _permissions;

    public StudentPagesService(UsmsDbContext db, StudentContextService students, TermService terms,
        AcademicRecordService records, AttendanceService attendance, SchedulePublicationService schedules,
        DeprivationService deprivation, PermissionService permissions)
    {
        _permissions = permissions;
        _deprivation = deprivation;
        _db = db;
        _students = students;
        _terms = terms;
        _records = records;
        _attendance = attendance;
        _schedules = schedules;
    }

    // ---------- GET /api/student/dashboard (9c) ----------

    public async Task<StudentDashboardDto> GetDashboardAsync()
    {
        var student = await _students.GetAsync();
        var term = await _terms.GetCurrentAsync();
        var record = await _records.GetAsync(student.StudentID);
        var enrollments = await _students.GetEnrollmentsAsync(student.StudentID, term.TermID);
        var attendance = (await _attendance.TermTotalsByStudentAsync(new[] { student.StudentID }, term.TermID))[student.StudentID];
        // The attendance percent follows student.viewAttendance, like GET /api/student/attendance.
        var showAttendance = await _permissions.IsOnAsync("student.viewAttendance");
        var exams = await GetVisibleExamsAsync(student, term.TermID);

        var meetings = enrollments.SelectMany(e => e.Meetings()).ToList();
        var now = CairoTime.Now;
        var nowTime = TimeOnly.FromDateTime(now);
        var today = AcademicRules.ToWeekDay(now.DayOfWeek);

        // Today: classes that have not finished; the one in progress has isNow.
        var todayClasses = today is null
            ? new List<TodayClassDto>()
            : meetings.Where(m => m.Day == today && m.EndTime > nowTime)
                .OrderBy(m => m.StartTime)
                .Select(m => new TodayClassDto
                {
                    StartTime = m.StartTime, EndTime = m.EndTime,
                    CourseCode = m.CourseCode, CourseName = m.CourseName,
                    ActivityType = m.Type, InstructorName = m.InstructorName, RoomCode = m.RoomCode,
                    IsNow = m.StartTime <= nowTime && nowTime < m.EndTime
                }).ToList();

        // Next class: the first class on a later day.
        NextClassDto? nextClass = null;
        for (var offset = 1; offset <= 7 && nextClass is null; offset++)
        {
            var day = AcademicRules.ToWeekDay(now.AddDays(offset).DayOfWeek);
            if (day is null) continue;
            var first = meetings.Where(m => m.Day == day).OrderBy(m => m.StartTime).FirstOrDefault();
            if (first is null) continue;
            nextClass = new NextClassDto
            {
                Day = first.Day, IsTomorrow = offset == 1,
                StartTime = first.StartTime, EndTime = first.EndTime,
                CourseCode = first.CourseCode, CourseName = first.CourseName,
                ActivityType = first.Type, InstructorName = first.InstructorName, RoomCode = first.RoomCode
            };
        }

        var nextExam = exams.Where(e => !e.Completed)
            .OrderBy(e => e.ExamDate).ThenBy(e => e.StartTime)
            .Select(e => new NextExamDto
            {
                ExamType = e.ExamType, ExamDate = e.ExamDate, StartTime = e.StartTime,
                CourseCode = e.CourseCode, CourseName = e.CourseName, RoomCode = e.RoomCode
            })
            .FirstOrDefault();

        var form = await _db.RegistrationForms.AsNoTracking()
            .Where(f => f.StudentID == student.StudentID && f.TermID == term.TermID)
            .Select(f => new { f.AdvisorNote })
            .FirstOrDefaultAsync();

        return new StudentDashboardDto
        {
            Student = new DashboardStudentDto
            {
                NameEn = student.NameEn, Level = student.Level, DepartmentName = student.DepartmentName,
                CollegeCode = student.CollegeCode, CollegeNameEn = student.CollegeNameEn
            },
            Term = new TermLabelDto { AcademicYear = term.AcademicYear, TermName = term.TermName },
            Metrics = new DashboardMetricsDto
            {
                CumulativeGPA = record.CumulativeGPA,
                GpaChange = record.GpaChange,
                AttendancePercent = showAttendance ? attendance.Percent : null, // 0 when nothing is recorded
                RegisteredCourses = enrollments.Count,
                CreditsEarned = record.TotalEarnedHours,
                GraduationCredits = student.GraduationCredits,
                NextExam = nextExam
            },
            Today = todayClasses,
            NextClass = nextClass,
            Advisor = student.AdvisorName is null ? null : new AdvisorNoteDto { Name = student.AdvisorName, Note = form?.AdvisorNote },
            Activity = await GetActivityAsync(student)
        };
    }

    // Activity: RegistrationSaved (RegistrationForm.SavedAt), ExamsPublished (ExamPublication.PublishedAt
    // of the student's college, terms the student is enrolled in), ResultsPublished (one per published
    // course, CourseOffering.PublishedAt). Newest first.
    private async Task<List<ActivityDto>> GetActivityAsync(StudentInfo student)
    {
        var items = new List<ActivityDto>();

        var forms = await _db.RegistrationForms.AsNoTracking()
            .Where(f => f.StudentID == student.StudentID)
            .Select(f => new { f.SavedAt, f.Term.AcademicYear, f.Term.TermName })
            .ToListAsync();
        items.AddRange(forms.Select(f => new ActivityDto
        {
            Type = "RegistrationSaved",
            Title = "Registration form saved",
            Detail = AcademicRules.TermLabel(f.AcademicYear, f.TermName),
            OccurredAt = f.SavedAt
        }));

        var termIds = await _db.Enrollments.AsNoTracking()
            .Where(e => e.StudentID == student.StudentID)
            .Select(e => e.Offering.TermID).Distinct().ToListAsync();
        var examPublications = await _db.ExamPublications.AsNoTracking()
            .Where(p => p.CollegeCode == student.CollegeCode && termIds.Contains(p.TermID)
                        && VisibleExamStatuses.Contains(p.Status) && p.PublishedAt != null)
            .Select(p => new { p.ExamType, p.PublishedAt, p.Term.AcademicYear, p.Term.TermName })
            .ToListAsync();
        items.AddRange(examPublications.Select(p => new ActivityDto
        {
            Type = "ExamsPublished",
            Title = $"{p.ExamType} exam schedule published",
            Detail = AcademicRules.TermLabel(p.AcademicYear, p.TermName),
            OccurredAt = p.PublishedAt!.Value
        }));

        var results = await _db.Enrollments.AsNoTracking()
            .Where(e => e.StudentID == student.StudentID
                        && e.Offering.ResultStatus == ResultStatus.Published && e.Offering.PublishedAt != null)
            .Select(e => new { e.Offering.Course.Code, e.Offering.Course.Name, e.Offering.PublishedAt })
            .ToListAsync();
        items.AddRange(results.Select(r => new ActivityDto
        {
            Type = "ResultsPublished",
            Title = "Results published",
            Detail = $"{r.Code} · {r.Name}",
            OccurredAt = r.PublishedAt!.Value
        }));

        return items.OrderByDescending(i => i.OccurredAt).ToList();
    }

    // ---------- GET /api/student/schedule (9f) ----------

    public async Task<ScheduleDto> GetScheduleAsync()
    {
        var student = await _students.GetAsync();
        var term = await _terms.GetCurrentAsync();
        // Rule C4 (9w): no meetings of a level whose schedule is Draft.
        var publishedLevels = await _schedules.VisibleLevelsAsync(student.CollegeCode, term.TermID);
        var enrollments = (await _students.GetEnrollmentsAsync(student.StudentID, term.TermID))
            .Where(e => publishedLevels.Contains(e.CourseLevel))
            .ToList();
        var savedAt = await _db.RegistrationForms.AsNoTracking()
            .Where(f => f.StudentID == student.StudentID && f.TermID == term.TermID)
            .Select(f => (DateTime?)f.SavedAt)
            .FirstOrDefaultAsync();

        return new ScheduleDto
        {
            Student = student.Header,
            Advisor = student.AdvisorName is null ? null : new AdvisorContactDto { Name = student.AdvisorName, Email = student.AdvisorEmail ?? "" },
            RegistrationSavedAt = savedAt,
            Meetings = enrollments.SelectMany(e => e.Meetings())
                .OrderBy(m => m.Day).ThenBy(m => m.StartTime)
                .Select(m => new MeetingDto
                {
                    OfferingID = m.OfferingID, CourseCode = m.CourseCode, CourseName = m.CourseName,
                    Type = m.Type, GroupNumber = m.GroupNumber, Day = m.Day,
                    StartTime = m.StartTime, EndTime = m.EndTime, RoomCode = m.RoomCode,
                    InstructorName = m.InstructorName
                }).ToList()
        };
    }

    // ---------- GET /api/student/attendance (9f) ----------

    public async Task<AttendancePageDto> GetAttendanceAsync()
    {
        var student = await _students.GetAsync();
        var term = await _terms.GetCurrentAsync();
        var enrollments = await _students.GetEnrollmentsAsync(student.StudentID, term.TermID);
        var enrollmentIds = enrollments.Select(e => e.EnrollmentID).ToList();

        var sessions = await _db.Attendances.AsNoTracking()
            .Where(a => enrollmentIds.Contains(a.EnrollmentID))
            .Select(a => new
            {
                a.EnrollmentID, a.Status, a.Session.GroupID, a.Session.SessionNumber, a.Session.SessionDate,
                GroupType = a.Session.Group != null ? (GroupType?)a.Session.Group.GroupType : null,
                GroupStart = a.Session.Group != null ? (TimeOnly?)a.Session.Group.StartTime : null
            })
            .ToListAsync();
        var deprived = await _deprivation.DeprivedAsync(enrollmentIds);

        var courses = enrollments.Select(e =>
        {
            var rows = sessions.Where(s => s.EnrollmentID == e.EnrollmentID).ToList();
            var totals = new AttendanceTotals();
            foreach (var r in rows) totals.Add(r.Status);

            return new CourseAttendanceDto
            {
                OfferingID = e.OfferingID,
                CourseCode = e.CourseCode,
                CourseName = e.CourseName,
                CreditHours = e.CreditHours,
                ActivityType = e.ActivityType,
                Percent = totals.Percent,
                Status = AcademicRules.AttendanceStatus(totals.Percent, totals.Total, student.AttendanceWarningPct),
                Present = totals.Present, Late = totals.Late, Absent = totals.Absent,
                Attended = totals.Attended, Total = totals.Total,
                Deprived = deprived.Contains(e.EnrollmentID),
                Sessions = rows
                    .OrderBy(r => r.GroupID is null ? 0 : 1).ThenBy(r => r.SessionNumber)
                    .Select(r => new SessionAttendanceDto
                    {
                        SessionType = r.GroupID is null ? "Lecture" : r.GroupType!.Value.ToString(),
                        SessionNumber = r.SessionNumber,
                        SessionDate = r.SessionDate,
                        StartTime = r.GroupID is null ? e.LectureStart : r.GroupStart!.Value,
                        EndTime = r.GroupID is null ? e.LectureEnd : AcademicRules.GroupEnd(r.GroupStart!.Value),
                        Status = r.Status
                    }).ToList()
            };
        }).ToList();

        return new AttendancePageDto
        {
            Student = student.Header,
            Advisor = student.AdvisorName is null ? null : new AdvisorNameDto { Name = student.AdvisorName },
            Courses = courses
        };
    }

    // ---------- GET /api/student/results (9g) ----------

    public async Task<ResultsPageDto> GetResultsAsync()
    {
        var student = await _students.GetAsync();
        var record = await _records.GetAsync(student.StudentID);
        var scale = await _db.GradeScales.AsNoTracking()
            .OrderByDescending(g => g.MinTotal)
            .Select(g => new GradeScaleDto { Letter = g.Letter, MinTotal = g.MinTotal, GradePoints = g.GradePoints })
            .ToListAsync();

        return new ResultsPageDto
        {
            Student = new ResultsStudentDto
            {
                LoginID = student.LoginID, NameEn = student.NameEn, DepartmentName = student.DepartmentName,
                Level = student.Level, AcademicStatus = student.AcademicStatus
            },
            Terms = record.Terms.Select(t => new ResultsTermDto
            {
                TermID = t.TermID,
                AcademicYear = t.AcademicYear,
                TermName = t.TermName,
                Published = t.Published,
                Courses = t.Courses.Select(c => new ResultCourseDto
                {
                    OfferingID = c.OfferingID, CourseCode = c.CourseCode, CourseName = c.CourseName,
                    CreditHours = c.CreditHours, TotalScore = c.TotalScore, Letter = c.Letter, Passed = c.Passed
                }).ToList(),
                RegisteredHours = t.RegisteredHours,
                EarnedHours = t.EarnedHours,
                SemesterGPA = t.SemesterGPA,
                CumulativeGPA = t.CumulativeGPA
            }).ToList(),
            GradeScale = scale
        };
    }

    // ---------- GET /api/student/exams (9g) ----------

    public async Task<ExamsPageDto> GetExamsAsync()
    {
        var student = await _students.GetAsync();
        var term = await _terms.GetCurrentAsync();
        return new ExamsPageDto
        {
            Student = new ExamsStudentDto { LoginID = student.LoginID, NameEn = student.NameEn },
            Exams = (await GetVisibleExamsAsync(student, term.TermID))
                .OrderBy(e => e.ExamDate).ThenBy(e => e.StartTime).ToList()
        };
    }

    // Exams of the student's current enrollments whose ExamPublication (college, term, type) is
    // Published or UnpublishedChanges (9w C4); nothing while Draft or without a publication row.
    private async Task<List<StudentExamDto>> GetVisibleExamsAsync(StudentInfo student, int termId)
    {
        var visibleTypes = await _db.ExamPublications.AsNoTracking()
            .Where(p => p.CollegeCode == student.CollegeCode && p.TermID == termId && VisibleExamStatuses.Contains(p.Status))
            .Select(p => p.ExamType)
            .ToListAsync();
        if (visibleTypes.Count == 0) return new List<StudentExamDto>();

        var rows = await _db.Exams.AsNoTracking()
            .Where(x => x.Offering.TermID == termId && visibleTypes.Contains(x.ExamType)
                        && x.Offering.Enrollments.Any(e => e.StudentID == student.StudentID))
            .Select(x => new
            {
                x.ExamID, x.OfferingID, x.Offering.Course.Code, x.Offering.Course.Name, x.ExamType,
                x.ExamDate, x.StartTime, x.EndTime, x.CommitteeName, x.RoomCode,
                EnrollmentID = x.Offering.Enrollments
                    .Where(e => e.StudentID == student.StudentID)
                    .Select(e => e.EnrollmentID)
                    .First(),
                SeatNumber = x.ExamSeats
                    .Where(s => s.Enrollment.StudentID == student.StudentID)
                    .Select(s => s.SeatNumber)
                    .FirstOrDefault()
            })
            .ToListAsync();
        var deprived = await _deprivation.DeprivedAsync(rows.Select(x => x.EnrollmentID).Distinct().ToList());

        var now = CairoTime.Now;
        return rows.Select(x => new StudentExamDto
        {
            ExamID = x.ExamID, OfferingID = x.OfferingID, CourseCode = x.Code, CourseName = x.Name,
            ExamType = x.ExamType, ExamDate = x.ExamDate, StartTime = x.StartTime, EndTime = x.EndTime,
            CommitteeName = x.CommitteeName, RoomCode = x.RoomCode, SeatNumber = x.SeatNumber,
            Completed = x.ExamDate.ToDateTime(x.EndTime) <= now,
            Deprived = x.ExamType == ExamType.Final && deprived.Contains(x.EnrollmentID)
        }).ToList();
    }

    // ---------- GET /api/student/transcript (9h) ----------
    // 200 even when student.downloadTranscript is off (the permission only locks Print / Download).

    public async Task<TranscriptDto> GetTranscriptAsync()
    {
        var student = await _students.GetAsync();
        var record = await _records.GetAsync(student.StudentID);
        var published = record.PublishedTerms.ToList();

        return new TranscriptDto
        {
            Student = new TranscriptStudentDto
            {
                LoginID = student.LoginID,
                NameEn = student.NameEn,
                NationalIDMasked = NationalIdMask.Mask(student.NationalID),
                CollegeName = student.CollegeNameEn,
                DepartmentName = student.DepartmentName,
                Level = student.Level,
                EnrollmentDate = student.EnrollmentDate
            },
            IssuedOn = CairoTime.Today,
            Terms = published.Select(t => new TranscriptTermDto
            {
                TermID = t.TermID,
                AcademicYear = t.AcademicYear,
                TermName = t.TermName,
                Courses = t.Courses.Select(c => new TranscriptCourseDto
                {
                    CourseCode = c.CourseCode, CourseName = c.CourseName, CreditHours = c.CreditHours, Letter = c.Letter,
                    Passed = c.Passed
                }).ToList(),
                SemesterGPA = t.SemesterGPA,
                CumulativeGPA = t.CumulativeGPA
            }).ToList(),
            CumulativeGPA = record.CumulativeGPA,
            TotalEarnedHours = record.TotalEarnedHours
        };
    }
}
