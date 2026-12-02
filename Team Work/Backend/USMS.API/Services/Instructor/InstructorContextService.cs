using Microsoft.EntityFrameworkCore;
using USMS.API.Infrastructure;
using USMS.API.Services.Shared;
using USMS.Data;
using USMS.Data.Enums;

// Namespace "Instructors" (plural), the same pattern as the Student code.
namespace USMS.API.Services.Instructors;

public class InstructorInfo
{
    public int StaffID { get; init; }
    public string LoginID { get; init; } = null!;
    public string NameEn { get; init; } = null!;
    public AcademicRank AcademicRank { get; init; }
    public string DepartmentName { get; init; } = null!;
    public string CollegeCode { get; init; } = null!;
    public string CollegeNameEn { get; init; } = null!;
    public byte GraduationCredits { get; init; }
    public byte AttendanceWarningPct { get; init; }
}

// An offering taught (lecture) by the signed-in instructor, with its groups.
public class OfferingInfo
{
    public int OfferingID { get; init; }
    public int TermID { get; init; }
    public int CourseID { get; init; }
    public string CourseCode { get; init; } = null!;
    public string CourseName { get; init; } = null!;
    public byte CreditHours { get; init; }
    public AcademicLevel Level { get; init; }
    public ActivityType ActivityType { get; init; }
    public WeekDay LectureDay { get; init; }
    public TimeOnly LectureStart { get; init; }
    public string LectureRoomCode { get; init; } = null!;
    public ResultStatus ResultStatus { get; init; }
    public string? ReturnReason { get; init; }
    public int EnrolledCount { get; init; }
    public List<DepartmentRef> Departments { get; init; } = new();
    public List<GroupInfo> Groups { get; init; } = new();

    public TimeOnly LectureEnd => AcademicRules.LectureEnd(LectureStart, CreditHours);

    // One department → its name; shared → names joined with " · " by department code; general → null (9l).
    public string? DepartmentName => Departments.Count == 0
        ? null
        : string.Join(" · ", Departments.OrderBy(d => d.Code).Select(d => d.Name));

    // Section or Lab when the course has groups, otherwise null.
    public GroupType? GroupType => Groups.Count == 0 ? null : Groups[0].GroupType;
}

public class DepartmentRef
{
    public string Code { get; init; } = null!;
    public string Name { get; init; } = null!;
}

public class GroupInfo
{
    public int GroupID { get; init; }
    public byte GroupNumber { get; init; }
    public GroupType GroupType { get; init; }
    public WeekDay Day { get; init; }
    public TimeOnly StartTime { get; init; }
    public string RoomCode { get; init; } = null!;
    public string TaName { get; init; } = null!;
    public int StudentCount { get; init; }
    public TimeOnly EndTime => AcademicRules.GroupEnd(StartTime);
}

public class InstructorContextService
{
    private readonly UsmsDbContext _db;
    private readonly ICurrentUser _user;

    public InstructorContextService(UsmsDbContext db, ICurrentUser user)
    {
        _db = db;
        _user = user;
    }

    public async Task<InstructorInfo> GetAsync()
    {
        var id = _user.PersonID;
        return await _db.StaffMembers.AsNoTracking()
            .Where(s => s.PersonID == id)
            .Select(s => new InstructorInfo
            {
                StaffID = s.PersonID,
                LoginID = s.UserAccount!.LoginID,
                NameEn = s.NameEn,
                AcademicRank = s.AcademicRank,
                DepartmentName = s.Department.Name,
                CollegeCode = s.Department.CollegeCode,
                CollegeNameEn = s.Department.College.NameEn,
                GraduationCredits = s.Department.College.GraduationCredits,
                AttendanceWarningPct = s.Department.College.AttendanceWarningPct
            })
            .FirstOrDefaultAsync() ?? throw ApiException.NotFound("Instructor not found.");
    }

    // Offerings of a term whose lecture is taught by the instructor, sorted by course code.
    public Task<List<OfferingInfo>> GetOfferingsAsync(int staffId, int termId)
        => Query(o => o.InstructorStaffID == staffId && o.TermID == termId);

    // One offering of the instructor (any term); 404 not_found when it is not his.
    public async Task<OfferingInfo> GetOfferingAsync(int staffId, int offeringId)
        => (await Query(o => o.InstructorStaffID == staffId && o.OfferingID == offeringId)).FirstOrDefault()
           ?? throw ApiException.NotFound("Course not found.");

    private Task<List<OfferingInfo>> Query(System.Linq.Expressions.Expression<Func<USMS.Data.Entities.CourseOffering, bool>> filter)
        => _db.CourseOfferings.AsNoTracking()
            .Where(filter)
            .OrderBy(o => o.Course.Code)
            .Select(o => new OfferingInfo
            {
                OfferingID = o.OfferingID,
                TermID = o.TermID,
                CourseID = o.CourseID,
                CourseCode = o.Course.Code,
                CourseName = o.Course.Name,
                CreditHours = o.Course.CreditHours,
                Level = o.Course.Level,
                ActivityType = o.Course.ActivityType,
                LectureDay = o.LectureDay,
                LectureStart = o.LectureStart,
                LectureRoomCode = o.LectureRoomCode,
                ResultStatus = o.ResultStatus,
                ReturnReason = o.ReturnReason,
                EnrolledCount = o.Enrollments.Count(),
                Departments = o.Course.DepartmentCourses
                    .Select(d => new DepartmentRef { Code = d.Department.Code, Name = d.Department.Name }).ToList(),
                Groups = o.ClassGroups.OrderBy(g => g.GroupNumber).Select(g => new GroupInfo
                {
                    GroupID = g.GroupID,
                    GroupNumber = g.GroupNumber,
                    GroupType = g.GroupType,
                    Day = g.Day,
                    StartTime = g.StartTime,
                    RoomCode = g.RoomCode,
                    TaName = g.TAStaff.NameEn,
                    StudentCount = g.Enrollments.Count()
                }).ToList()
            })
            .ToListAsync();
}
