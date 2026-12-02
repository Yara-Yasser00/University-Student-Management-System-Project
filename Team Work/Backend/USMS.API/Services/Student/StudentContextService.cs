using Microsoft.EntityFrameworkCore;
using USMS.API.Dtos.Students;
using USMS.API.Infrastructure;
using USMS.API.Services.Shared;
using USMS.Data;
using USMS.Data.Entities;
using USMS.Data.Enums;

// Namespace "Students" (plural): "Student" would hide the entity class USMS.Data.Entities.Student.
namespace USMS.API.Services.Students;

// Basic data of the signed-in student, loaded once per request.
public class StudentInfo
{
    public int StudentID { get; init; }
    public string LoginID { get; init; } = null!;
    public string NameEn { get; init; } = null!;
    public string NationalID { get; init; } = null!;
    public AcademicLevel Level { get; init; }
    public AcademicStatus AcademicStatus { get; init; }
    public DateOnly EnrollmentDate { get; init; }
    public string CollegeCode { get; init; } = null!;
    public string CollegeNameEn { get; init; } = null!;
    public byte GraduationCredits { get; init; }
    public byte AttendanceWarningPct { get; init; }
    public int? DepartmentID { get; init; }
    public string? DepartmentName { get; init; }
    public string? HeadOfDepartmentName { get; init; }
    public int? AdvisorStaffID { get; init; }
    public string? AdvisorName { get; init; }
    public string? AdvisorEmail { get; init; }

    public StudentHeaderDto Header => new()
    {
        LoginID = LoginID, NameEn = NameEn, DepartmentName = DepartmentName, Level = Level
    };
}

// One meeting of a registered course: the lecture, or the registered Section / Lab group.
public class Meeting
{
    public int EnrollmentID { get; init; }
    public int OfferingID { get; init; }
    public string CourseCode { get; init; } = null!;
    public string CourseName { get; init; } = null!;
    public string Type { get; init; } = null!; // Lecture / Section / Lab
    public byte? GroupNumber { get; init; }
    public WeekDay Day { get; init; }
    public TimeOnly StartTime { get; init; }
    public TimeOnly EndTime { get; init; }
    public string RoomCode { get; init; } = null!;
    public string InstructorName { get; init; } = null!;
}

// A current-term enrollment with the course, lecture and group data.
public class CurrentEnrollment
{
    public int EnrollmentID { get; init; }
    public int OfferingID { get; init; }
    public int CourseID { get; init; }
    public string CourseCode { get; init; } = null!;
    public string CourseName { get; init; } = null!;
    public byte CreditHours { get; init; }
    public AcademicLevel CourseLevel { get; init; }
    public ActivityType ActivityType { get; init; }
    public WeekDay LectureDay { get; init; }
    public TimeOnly LectureStart { get; init; }
    public string LectureRoomCode { get; init; } = null!;
    public string InstructorName { get; init; } = null!;
    public int? GroupID { get; init; }
    public byte? GroupNumber { get; init; }
    public GroupType? GroupType { get; init; }
    public WeekDay? GroupDay { get; init; }
    public TimeOnly? GroupStart { get; init; }
    public string? GroupRoomCode { get; init; }
    public string? TaName { get; init; }

    public TimeOnly LectureEnd => AcademicRules.LectureEnd(LectureStart, CreditHours);

    public IEnumerable<Meeting> Meetings()
    {
        yield return new Meeting
        {
            EnrollmentID = EnrollmentID, OfferingID = OfferingID, CourseCode = CourseCode, CourseName = CourseName,
            Type = "Lecture", GroupNumber = null, Day = LectureDay, StartTime = LectureStart, EndTime = LectureEnd,
            RoomCode = LectureRoomCode, InstructorName = InstructorName
        };
        if (GroupID is not null)
        {
            yield return new Meeting
            {
                EnrollmentID = EnrollmentID, OfferingID = OfferingID, CourseCode = CourseCode, CourseName = CourseName,
                Type = GroupType!.Value.ToString(), GroupNumber = GroupNumber, Day = GroupDay!.Value,
                StartTime = GroupStart!.Value, EndTime = AcademicRules.GroupEnd(GroupStart.Value),
                RoomCode = GroupRoomCode!, InstructorName = TaName!
            };
        }
    }
}

public class StudentContextService
{
    private readonly UsmsDbContext _db;
    private readonly ICurrentUser _user;

    public StudentContextService(UsmsDbContext db, ICurrentUser user)
    {
        _db = db;
        _user = user;
    }

    // The signed-in student.
    public Task<StudentInfo> GetAsync() => GetByIdAsync(_user.PersonID);

    public async Task<StudentInfo> GetByIdAsync(int id)
    {
        return await _db.Students.AsNoTracking()
            .Where(s => s.PersonID == id)
            .Select(s => new StudentInfo
            {
                StudentID = s.PersonID,
                LoginID = s.UserAccount!.LoginID,
                NameEn = s.NameEn,
                NationalID = s.NationalID,
                Level = s.Level,
                AcademicStatus = s.AcademicStatus,
                EnrollmentDate = s.EnrollmentDate,
                CollegeCode = s.CollegeCode,
                CollegeNameEn = s.College.NameEn,
                GraduationCredits = s.College.GraduationCredits,
                AttendanceWarningPct = s.College.AttendanceWarningPct,
                DepartmentID = s.DepartmentID,
                DepartmentName = s.Department != null ? s.Department.Name : null,
                HeadOfDepartmentName = s.Department != null && s.Department.HeadStaff != null ? s.Department.HeadStaff.NameEn : null,
                AdvisorStaffID = s.AdvisorStaffID,
                AdvisorName = s.AdvisorStaff != null ? s.AdvisorStaff.NameEn : null,
                AdvisorEmail = s.AdvisorStaff != null && s.AdvisorStaff.UserAccount != null ? s.AdvisorStaff.UserAccount.Email : null
            })
            .FirstOrDefaultAsync() ?? throw ApiException.NotFound("Student not found.");
    }

    // The student's enrollments of one term with lecture and group data.
    public Task<List<CurrentEnrollment>> GetEnrollmentsAsync(int studentId, int termId)
        => _db.Enrollments.AsNoTracking()
            .Where(e => e.StudentID == studentId && e.Offering.TermID == termId)
            .OrderBy(e => e.Offering.Course.Code)
            .Select(e => new CurrentEnrollment
            {
                EnrollmentID = e.EnrollmentID,
                OfferingID = e.OfferingID,
                CourseID = e.Offering.CourseID,
                CourseCode = e.Offering.Course.Code,
                CourseName = e.Offering.Course.Name,
                CreditHours = e.Offering.Course.CreditHours,
                CourseLevel = e.Offering.Course.Level,
                ActivityType = e.Offering.Course.ActivityType,
                LectureDay = e.Offering.LectureDay,
                LectureStart = e.Offering.LectureStart,
                LectureRoomCode = e.Offering.LectureRoomCode,
                InstructorName = e.Offering.InstructorStaff.NameEn,
                GroupID = e.GroupID,
                GroupNumber = e.Group != null ? e.Group.GroupNumber : null,
                GroupType = e.Group != null ? e.Group.GroupType : null,
                GroupDay = e.Group != null ? e.Group.Day : null,
                GroupStart = e.Group != null ? e.Group.StartTime : null,
                GroupRoomCode = e.Group != null ? e.Group.RoomCode : null,
                TaName = e.Group != null ? e.Group.TAStaff.NameEn : null
            })
            .ToListAsync();
}
