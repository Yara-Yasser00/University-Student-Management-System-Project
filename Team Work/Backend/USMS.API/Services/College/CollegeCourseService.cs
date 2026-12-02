using Microsoft.EntityFrameworkCore;
using USMS.API.Dtos.Colleges;
using USMS.API.Infrastructure;
using USMS.API.Services.Shared;
using USMS.Data;
using USMS.Data.Entities;
using USMS.Data.Enums;

namespace USMS.API.Services.Colleges;

// College Admin courses (9q, Q12, Q43). One prerequisite per course in the API (rules 14).
// A course with no DepartmentCourse row is a general course (rules 9.1).
public class CollegeCourseService
{
    private const string CodeNameMessage = "Enter the course code and name.";
    private const string JuniorSeniorMessage = "A Junior or Senior course must be offered to at least one department.";

    private static readonly AcademicLevel[] DepartmentLevels = { AcademicLevel.Junior, AcademicLevel.Senior };

    private readonly UsmsDbContext _db;
    private readonly ICurrentUser _user;
    private readonly TermService _terms;

    public CollegeCourseService(UsmsDbContext db, ICurrentUser user, TermService terms)
    {
        _db = db;
        _user = user;
        _terms = terms;
    }

    // ---------- GET /api/college/courses/summary ----------

    public async Task<CourseSummaryDto> SummaryAsync()
    {
        var code = _user.RequiredCollegeCode;
        var general = await _db.Courses.AsNoTracking()
            .Where(c => c.CollegeCode == code && !c.DepartmentCourses.Any())
            .Select(c => c.Status)
            .ToListAsync();

        var departments = await _db.Departments.AsNoTracking()
            .Where(d => d.CollegeCode == code)
            .OrderBy(d => d.Code)
            .Select(d => new DepartmentCoursesCardDto
            {
                DepartmentID = d.DepartmentID,
                Code = d.Code,
                Name = d.Name,
                HeadName = d.HeadStaff != null ? d.HeadStaff.NameEn : null,
                Status = d.Status,
                CourseCount = d.DepartmentCourses.Count(),
                ActiveCount = d.DepartmentCourses.Count(dc => dc.Course.Status == EntityStatus.Active),
                StudentCount = d.Students.Count(s => DepartmentLevels.Contains(s.Level))
            })
            .ToListAsync();

        return new CourseSummaryDto
        {
            General = new GeneralCoursesCardDto
            {
                CourseCount = general.Count,
                ActiveCount = general.Count(s => s == EntityStatus.Active)
            },
            Departments = departments
        };
    }

    // ---------- Course tables ----------
    // GET /api/college/departments/{departmentID}/courses?search=&level=
    // GET /api/college/courses?general=true&search=&level=   (general=false or absent: every course)

    public async Task<PagedResult<CourseListItemDto>> ListAsync(int? departmentId, bool general, string? search,
        AcademicLevel? level, int? page, int? pageSize)
    {
        var code = _user.RequiredCollegeCode;
        var (p, size) = Paging.Normalize(page, pageSize);

        if (departmentId is not null && !await _db.Departments.AnyAsync(d => d.DepartmentID == departmentId && d.CollegeCode == code))
            throw ApiException.NotFound("Department not found.");

        var query = _db.Courses.AsNoTracking().Where(c => c.CollegeCode == code);
        if (departmentId is not null) query = query.Where(c => c.DepartmentCourses.Any(dc => dc.DepartmentID == departmentId));
        else if (general) query = query.Where(c => !c.DepartmentCourses.Any());
        if (!string.IsNullOrWhiteSpace(search))
        {
            var t = search.Trim();
            query = query.Where(c => c.Code.Contains(t) || c.Name.Contains(t));
        }
        if (level is not null) query = query.Where(c => c.Level == level);

        var total = await query.CountAsync();
        var rows = await query
            .OrderBy(c => c.Code)
            .Skip((p - 1) * size).Take(size)
            .Select(c => new
            {
                c.CourseID, c.Code, c.Name, c.Level, c.CreditHours, c.ActivityType, c.Status,
                Prerequisite = c.Prerequisites.OrderBy(x => x.PrerequisiteCourse.Code)
                    .Select(x => new CourseRefDto { CourseID = x.PrerequisiteCourseID, Code = x.PrerequisiteCourse.Code, Name = x.PrerequisiteCourse.Name })
                    .FirstOrDefault(),
                Departments = c.DepartmentCourses.OrderBy(dc => dc.Department.Code)
                    .Select(dc => new DepartmentCodeDto { DepartmentID = dc.DepartmentID, Code = dc.Department.Code }).ToList()
            })
            .ToListAsync();

        return new PagedResult<CourseListItemDto>
        {
            Items = rows.Select(c => new CourseListItemDto
            {
                CourseID = c.CourseID, Code = c.Code, Name = c.Name, Level = c.Level, CreditHours = c.CreditHours,
                ActivityType = c.ActivityType, Prerequisite = c.Prerequisite, Departments = c.Departments,
                IsShared = c.Departments.Count > 1, Status = c.Status
            }).ToList(),
            Page = p,
            PageSize = size,
            TotalCount = total
        };
    }

    // ---------- GET /api/college/courses/{courseID} ----------

    public async Task<CourseRecordDto> GetAsync(int courseId)
    {
        var code = _user.RequiredCollegeCode;
        var term = await _terms.GetCurrentAsync();

        var c = await _db.Courses.AsNoTracking()
            .Where(x => x.CourseID == courseId && x.CollegeCode == code)
            .Select(x => new
            {
                x.CourseID, x.Code, x.Name, x.Level, x.CreditHours, x.ActivityType, x.Status,
                Prerequisite = x.Prerequisites.OrderBy(pr => pr.PrerequisiteCourse.Code)
                    .Select(pr => new CourseRefDto { CourseID = pr.PrerequisiteCourseID, Code = pr.PrerequisiteCourse.Code, Name = pr.PrerequisiteCourse.Name })
                    .FirstOrDefault(),
                Departments = x.DepartmentCourses.OrderBy(dc => dc.Department.Code)
                    .Select(dc => new DepartmentCodeNameDto { DepartmentID = dc.DepartmentID, Code = dc.Department.Code, Name = dc.Department.Name })
                    .ToList()
            })
            .FirstOrDefaultAsync() ?? throw ApiException.NotFound("Course not found.");

        var offering = await _db.CourseOfferings.AsNoTracking()
            .Where(o => o.CourseID == courseId && o.TermID == term.TermID)
            .Select(o => new
            {
                o.OfferingID, Instructor = o.InstructorStaff.NameEn, o.LectureDay, o.LectureStart, o.LectureRoomCode,
                Enrolled = o.Enrollments.Count(),
                Groups = o.ClassGroups.OrderBy(g => g.GroupNumber).Select(g => new
                {
                    g.GroupNumber, g.GroupType, Ta = g.TAStaff.NameEn, g.Day, g.StartTime, g.RoomCode, g.SeatCapacity
                }).ToList()
            })
            .FirstOrDefaultAsync();

        return new CourseRecordDto
        {
            CourseID = c.CourseID, Code = c.Code, Name = c.Name, Level = c.Level, CreditHours = c.CreditHours,
            ActivityType = c.ActivityType, Status = c.Status, Prerequisite = c.Prerequisite, Departments = c.Departments,
            EnrolledCount = offering?.Enrolled ?? 0,
            LastTermSuccessRate = await LastTermSuccessRateAsync(courseId),
            ThisTerm = offering is null ? null : new CourseThisTermDto
            {
                OfferingID = offering.OfferingID,
                InstructorName = offering.Instructor,
                Lecture = new CourseLectureDto
                {
                    Day = offering.LectureDay, StartTime = offering.LectureStart,
                    EndTime = AcademicRules.LectureEnd(offering.LectureStart, c.CreditHours), RoomCode = offering.LectureRoomCode
                },
                Groups = offering.Groups.Select(g => new CourseThisTermGroupDto
                {
                    GroupNumber = g.GroupNumber, GroupType = g.GroupType, TaName = g.Ta, Day = g.Day,
                    StartTime = g.StartTime, EndTime = AcademicRules.GroupEnd(g.StartTime), RoomCode = g.RoomCode,
                    SeatCapacity = g.SeatCapacity
                }).ToList()
            }
        };
    }

    // Percent passed (total 60 or more) of the enrollments with all five marks, in the last term
    // whose offering of this course is Published; null when there is none (9q, Q25).
    private async Task<int?> LastTermSuccessRateAsync(int courseId)
    {
        var last = await _db.CourseOfferings.AsNoTracking()
            .Where(o => o.CourseID == courseId && o.ResultStatus == ResultStatus.Published)
            .OrderByDescending(o => o.Term.StartDate)
            .Select(o => o.OfferingID)
            .FirstOrDefaultAsync();
        if (last == 0) return null;

        var totals = await _db.Enrollments.AsNoTracking()
            .Where(e => e.OfferingID == last && e.AttendanceMark != null && e.PracticalMark != null
                        && e.MidtermMark != null && e.OralMark != null && e.FinalMark != null)
            .Select(e => e.AttendanceMark!.Value + e.PracticalMark!.Value + e.MidtermMark!.Value + e.OralMark!.Value + e.FinalMark!.Value)
            .ToListAsync();
        if (totals.Count == 0) return null;
        return AcademicRules.RoundPercent(totals.Count(t => t >= AcademicRules.PassMark), totals.Count);
    }

    // ---------- POST /api/college/courses and PUT /api/college/courses/{courseID} (college.manageCourses) ----------
    // PUT ignores code. departmentIDs empty = general course. One prerequisite (replaces the stored ones).

    public async Task<CourseRecordDto> CreateAsync(CourseSaveRequest body)
    {
        var code = _user.RequiredCollegeCode;
        var v = new FieldValidator();
        var courseCode = v.Required(body.Code, "code", CodeNameMessage, 10);
        var name = v.Required(body.Name, "name", CodeNameMessage, 150);
        if (courseCode is not null && await _db.Courses.AnyAsync(c => c.CollegeCode == code && c.Code == courseCode))
            v.Add("code", $"The course code {courseCode} is already used in this college.");
        var departmentIds = await ValidateRestAsync(body, null, code, v);
        v.ThrowIfAny();

        await using var tx = await _db.Database.BeginTransactionAsync();
        var course = new Course
        {
            CollegeCode = code, Code = courseCode!, Name = name!, Level = body.Level!.Value,
            CreditHours = (byte)body.CreditHours!.Value, ActivityType = body.ActivityType!.Value, Status = EntityStatus.Active
        };
        _db.Courses.Add(course);
        await _db.SaveChangesAsync();

        await SaveLinksAsync(course.CourseID, departmentIds, body.PrerequisiteCourseID);
        await tx.CommitAsync();
        return await GetAsync(course.CourseID);
    }

    public async Task<CourseRecordDto> UpdateAsync(int courseId, CourseSaveRequest body)
    {
        var code = _user.RequiredCollegeCode;
        var course = await _db.Courses.FirstOrDefaultAsync(c => c.CourseID == courseId && c.CollegeCode == code)
                     ?? throw ApiException.NotFound("Course not found.");

        var v = new FieldValidator();
        var name = v.Required(body.Name, "name", CodeNameMessage, 150);
        var departmentIds = await ValidateRestAsync(body, courseId, code, v);
        v.ThrowIfAny();

        await using var tx = await _db.Database.BeginTransactionAsync();
        course.Name = name!;
        course.Level = body.Level!.Value;
        course.CreditHours = (byte)body.CreditHours!.Value;
        course.ActivityType = body.ActivityType!.Value;
        await _db.SaveChangesAsync();

        await SaveLinksAsync(courseId, departmentIds, body.PrerequisiteCourseID);
        await tx.CommitAsync();
        return await GetAsync(courseId);
    }

    private async Task<List<int>> ValidateRestAsync(CourseSaveRequest body, int? courseId, string code, FieldValidator v)
    {
        if (body.Level is null) v.Add("level", "Choose a level.");
        if (body.CreditHours is null || body.CreditHours < 1 || body.CreditHours > 4)
            v.Add("creditHours", "Credit hours must be from 1 to 4.");
        if (body.ActivityType is null) v.Add("activityType", "Choose Section, Lab or None.");

        var departmentIds = (body.DepartmentIDs ?? new List<int>()).Distinct().ToList();
        if (body.Level is AcademicLevel.Junior or AcademicLevel.Senior && departmentIds.Count == 0)
            v.Add("departmentIDs", JuniorSeniorMessage);
        else if (departmentIds.Count > 0)
        {
            var found = await _db.Departments.CountAsync(d => departmentIds.Contains(d.DepartmentID) && d.CollegeCode == code);
            if (found != departmentIds.Count) v.Add("departmentIDs", "Choose departments of this college.");
        }

        if (body.PrerequisiteCourseID is not null)
        {
            if (body.PrerequisiteCourseID == courseId)
                v.Add("prerequisiteCourseID", "A course cannot be its own prerequisite.");
            else if (!await _db.Courses.AnyAsync(c => c.CourseID == body.PrerequisiteCourseID && c.CollegeCode == code))
                v.Add("prerequisiteCourseID", "Choose a course of this college.");
        }

        return departmentIds;
    }

    private async Task SaveLinksAsync(int courseId, List<int> departmentIds, int? prerequisiteId)
    {
        var links = await _db.DepartmentCourses.Where(dc => dc.CourseID == courseId).ToListAsync();
        _db.DepartmentCourses.RemoveRange(links.Where(l => !departmentIds.Contains(l.DepartmentID)));
        foreach (var id in departmentIds.Where(id => links.All(l => l.DepartmentID != id)))
            _db.DepartmentCourses.Add(new DepartmentCourse { CourseID = courseId, DepartmentID = id });

        var prerequisites = await _db.CoursePrerequisites.Where(cp => cp.CourseID == courseId).ToListAsync();
        _db.CoursePrerequisites.RemoveRange(prerequisites.Where(cp => cp.PrerequisiteCourseID != prerequisiteId));
        if (prerequisiteId is not null && prerequisites.All(cp => cp.PrerequisiteCourseID != prerequisiteId))
            _db.CoursePrerequisites.Add(new CoursePrerequisite { CourseID = courseId, PrerequisiteCourseID = prerequisiteId.Value });

        await _db.SaveChangesAsync();
    }

    // ---------- POST .../activate and .../deactivate (college.manageCourses) ----------
    // Allowed while offered this term (Q13): the offering stays; the course cannot be offered in new terms.

    public async Task SetStatusAsync(int courseId, EntityStatus status)
    {
        var code = _user.RequiredCollegeCode;
        var course = await _db.Courses.FirstOrDefaultAsync(c => c.CourseID == courseId && c.CollegeCode == code)
                     ?? throw ApiException.NotFound("Course not found.");
        course.Status = status;
        await _db.SaveChangesAsync();
    }
}
