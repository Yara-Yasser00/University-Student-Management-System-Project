using USMS.API.Dtos.Students;
using USMS.Data.Enums;

// Namespace "Colleges" (plural), the same pattern as the Student and Instructor code.
namespace USMS.API.Dtos.Colleges;

// ---------- 9o GET /api/college/dashboard ----------
public class CollegeDashboardDto
{
    public DashboardCollegeDto College { get; set; } = null!;
    public AdminNameDto Admin { get; set; } = null!;
    public TermLabelDto Term { get; set; } = null!;
    public DashboardRegistrationDto Registration { get; set; } = null!;
    public CollegeMetricsDto Metrics { get; set; } = null!;
    public List<LevelCountDto> StudentsByLevel { get; set; } = new();
    public List<DepartmentCountDto> StudentsByDepartment { get; set; } = new();
    public List<NeedsAttentionDto> NeedsAttention { get; set; } = new();
    public SuccessRateDto? SuccessRate { get; set; }
}

public class DashboardCollegeDto
{
    public string CollegeCode { get; set; } = null!;
    public string NameEn { get; set; } = null!;
    public string? DeanName { get; set; }
}

public class AdminNameDto
{
    public string NameEn { get; set; } = null!;
}

public class DashboardRegistrationDto
{
    public string Status { get; set; } = null!;
    public ManualOverride ManualOverride { get; set; }
    public int? DaysUntilChange { get; set; }
}

public class CollegeMetricsDto
{
    public int Students { get; set; }
    public int Instructors { get; set; }
    public int Courses { get; set; }
    public int OfferedCourses { get; set; }
    public int Departments { get; set; }
}

public class LevelCountDto
{
    public AcademicLevel Level { get; set; }
    public int Count { get; set; }
    public int MinCredits { get; set; }
}

public class DepartmentCountDto
{
    public int? DepartmentID { get; set; }
    public string? DepartmentName { get; set; }
    public int Count { get; set; }
}

public class NeedsAttentionDto
{
    public string Type { get; set; } = null!;
    public int? Count { get; set; }
    public string Message { get; set; } = null!;
}

public class SuccessRateDto
{
    public int Percent { get; set; }
    public int Passed { get; set; }
    public int Failed { get; set; }
    public int CourseCount { get; set; }
}

// ---------- Lookups (9p, 9s, Q43) ----------
public class InstructorLookupDto
{
    public int StaffID { get; set; }
    public string LoginID { get; set; } = null!;
    public string NameEn { get; set; } = null!;
    public int DepartmentID { get; set; }
    public string DepartmentName { get; set; } = null!;
}

public class TeachingAssistantLookupDto
{
    public int StaffID { get; set; }
    public string NameEn { get; set; } = null!;
    public int DepartmentID { get; set; }
}

public class OfferingLookupDto
{
    public int OfferingID { get; set; }
    public string CourseCode { get; set; } = null!;
    public string CourseName { get; set; } = null!;
    public AcademicLevel Level { get; set; }
}

public class CourseLookupDto
{
    public int CourseID { get; set; }
    public string Code { get; set; } = null!;
    public string Name { get; set; } = null!;
    public AcademicLevel Level { get; set; }
    public EntityStatus Status { get; set; }
}

// ---------- 9p Students ----------
public class StudentListItemDto
{
    public int StudentID { get; set; }
    public string LoginID { get; set; } = null!;
    public string NameEn { get; set; } = null!;
    public int? DepartmentID { get; set; }
    public string? DepartmentName { get; set; }
    public AcademicLevel Level { get; set; }
    public int? AdvisorStaffID { get; set; }
    public string? AdvisorName { get; set; }
    public decimal? CumulativeGPA { get; set; }
    public int EarnedCredits { get; set; }
    public EntityStatus Status { get; set; }
}

public class StudentRecordDto
{
    public int StudentID { get; set; }
    public string LoginID { get; set; } = null!;
    public string NameEn { get; set; } = null!;
    public string NameAr { get; set; } = null!;
    public string Email { get; set; } = null!;
    public string Mobile { get; set; } = null!;
    public string Gender { get; set; } = null!;
    public string Nationality { get; set; } = null!;
    public DateOnly DateOfBirth { get; set; }
    public string NationalIDMasked { get; set; } = null!;
    public string CollegeCode { get; set; } = null!;
    public int? DepartmentID { get; set; }
    public string? DepartmentName { get; set; }
    public AcademicLevel Level { get; set; }
    public int? AdvisorStaffID { get; set; }
    public string? AdvisorName { get; set; }
    public EntityStatus Status { get; set; }
    public decimal? CumulativeGPA { get; set; }
    public int EarnedCredits { get; set; }
    public int GraduationCredits { get; set; }
    public int RegisteredHours { get; set; }
    public string GuardianName { get; set; } = null!;
    public string? GuardianOccupation { get; set; }
    public string GuardianMobile { get; set; } = null!;
    public string City { get; set; } = null!;
    public string CertificateType { get; set; } = null!;
    public string SchoolName { get; set; } = null!;
    public short GraduationYear { get; set; }
    public decimal PreviousScore { get; set; }
    public List<StudentCurrentCourseDto> CurrentCourses { get; set; } = new();
}

public class StudentCurrentCourseDto
{
    public string CourseCode { get; set; } = null!;
    public string CourseName { get; set; } = null!;
    public string InstructorName { get; set; } = null!;
    public WeekDay LectureDay { get; set; }
    public TimeOnly LectureStart { get; set; }
    public TimeOnly LectureEnd { get; set; }
    public byte CreditHours { get; set; }
}

public class StudentUpdateRequest
{
    public string? NameEn { get; set; }
    public string? NameAr { get; set; }
    public string? Mobile { get; set; }
    public int? DepartmentID { get; set; }
    public AcademicLevel? Level { get; set; }
    public int? AdvisorStaffID { get; set; }
    public string? GuardianName { get; set; }
    public string? GuardianOccupation { get; set; }
    public string? GuardianMobile { get; set; }
    public string? City { get; set; }
    public string? CertificateType { get; set; }
    public string? SchoolName { get; set; }
    public short? GraduationYear { get; set; }
    public decimal? PreviousScore { get; set; }
}

// ---------- 9p Instructors ----------
public class InstructorListItemDto
{
    public int StaffID { get; set; }
    public string LoginID { get; set; } = null!;
    public string NameEn { get; set; } = null!;
    public int DepartmentID { get; set; }
    public string DepartmentName { get; set; } = null!;
    public AcademicRank AcademicRank { get; set; }
    public List<CourseCodeItemDto> Courses { get; set; } = new();
    public int AdviseeCount { get; set; }
    public EntityStatus Status { get; set; }
}

public class CourseCodeItemDto
{
    public string CourseCode { get; set; } = null!;
}

public class InstructorRecordDto
{
    public int StaffID { get; set; }
    public string LoginID { get; set; } = null!;
    public string NameEn { get; set; } = null!;
    public string NameAr { get; set; } = null!;
    public string Email { get; set; } = null!;
    public string Mobile { get; set; } = null!;
    public int DepartmentID { get; set; }
    public string DepartmentName { get; set; } = null!;
    public AcademicRank AcademicRank { get; set; }
    public string? Specialization { get; set; }
    public EntityStatus Status { get; set; }
    public InstructorRecordMetricsDto Metrics { get; set; } = null!;
    public List<TeachingLoadDto> TeachingLoad { get; set; } = new();
    public List<InstructorAdviseeDto> Advisees { get; set; } = new();
}

public class InstructorRecordMetricsDto
{
    public int CourseCount { get; set; }
    public int TeachingHours { get; set; }
    public int AdviseeCount { get; set; }
    public int GroupCount { get; set; }
}

public class TeachingLoadDto
{
    public int OfferingID { get; set; }
    public string CourseCode { get; set; } = null!;
    public string CourseName { get; set; } = null!;
    public AcademicLevel Level { get; set; }
    public WeekDay LectureDay { get; set; }
    public TimeOnly LectureStart { get; set; }
    public TimeOnly LectureEnd { get; set; }
    public string RoomCode { get; set; } = null!;
    public int GroupCount { get; set; }
}

public class InstructorAdviseeDto
{
    public int StudentID { get; set; }
    public string LoginID { get; set; } = null!;
    public string NameEn { get; set; } = null!;
    public AcademicLevel Level { get; set; }
    public string? DepartmentName { get; set; }
    public decimal? CumulativeGPA { get; set; }
}

public class InstructorUpdateRequest
{
    public string? NameEn { get; set; }
    public string? NameAr { get; set; }
    public string? Mobile { get; set; }
    public int? DepartmentID { get; set; }
    public AcademicRank? AcademicRank { get; set; }
    public string? Specialization { get; set; }
}

// ---------- 9q Departments ----------
public class DepartmentListItemDto
{
    public int DepartmentID { get; set; }
    public string Code { get; set; } = null!;
    public string Name { get; set; } = null!;
    public int? HeadStaffID { get; set; }
    public string? HeadName { get; set; }
    public int StudentCount { get; set; }
    public int CourseCount { get; set; }
    public int InstructorCount { get; set; }
    public EntityStatus Status { get; set; }
}

public class DepartmentRecordDto
{
    public int DepartmentID { get; set; }
    public string Code { get; set; } = null!;
    public string Name { get; set; } = null!;
    public int? HeadStaffID { get; set; }
    public string? HeadName { get; set; }
    public EntityStatus Status { get; set; }
    public DepartmentMetricsDto Metrics { get; set; } = null!;
    public List<LevelOnlyCountDto> StudentsByLevel { get; set; } = new();
    public List<DepartmentInstructorDto> Instructors { get; set; } = new();
    public List<DepartmentCourseItemDto> Courses { get; set; } = new();
}

public class DepartmentMetricsDto
{
    public int Students { get; set; }
    public int Courses { get; set; }
    public int Instructors { get; set; }
}

public class LevelOnlyCountDto
{
    public AcademicLevel Level { get; set; }
    public int Count { get; set; }
}

public class DepartmentInstructorDto
{
    public int StaffID { get; set; }
    public string LoginID { get; set; } = null!;
    public string NameEn { get; set; } = null!;
    public AcademicRank AcademicRank { get; set; }
}

public class DepartmentCourseItemDto
{
    public int CourseID { get; set; }
    public string Code { get; set; } = null!;
    public string Name { get; set; } = null!;
    public AcademicLevel Level { get; set; }
    public byte CreditHours { get; set; }
    public ActivityType ActivityType { get; set; }
}

public class DepartmentCreateRequest
{
    public string? Code { get; set; }
    public string? Name { get; set; }
    public int? HeadStaffID { get; set; }
}

public class DepartmentUpdateRequest
{
    public string? Name { get; set; }
    public int? HeadStaffID { get; set; }
}

// ---------- 9q Courses ----------
public class CourseSummaryDto
{
    public GeneralCoursesCardDto General { get; set; } = null!;
    public List<DepartmentCoursesCardDto> Departments { get; set; } = new();
}

public class GeneralCoursesCardDto
{
    public int CourseCount { get; set; }
    public int ActiveCount { get; set; }
}

public class DepartmentCoursesCardDto
{
    public int DepartmentID { get; set; }
    public string Code { get; set; } = null!;
    public string Name { get; set; } = null!;
    public string? HeadName { get; set; }
    public EntityStatus Status { get; set; }
    public int CourseCount { get; set; }
    public int ActiveCount { get; set; }
    public int StudentCount { get; set; }
}

public class CourseListItemDto
{
    public int CourseID { get; set; }
    public string Code { get; set; } = null!;
    public string Name { get; set; } = null!;
    public AcademicLevel Level { get; set; }
    public byte CreditHours { get; set; }
    public ActivityType ActivityType { get; set; }
    public CourseRefDto? Prerequisite { get; set; }
    public List<DepartmentCodeDto> Departments { get; set; } = new();
    public bool IsShared { get; set; }
    public EntityStatus Status { get; set; }
}

public class CourseRefDto
{
    public int CourseID { get; set; }
    public string Code { get; set; } = null!;
    public string Name { get; set; } = null!;
}

public class DepartmentCodeDto
{
    public int DepartmentID { get; set; }
    public string Code { get; set; } = null!;
}

public class DepartmentCodeNameDto
{
    public int DepartmentID { get; set; }
    public string Code { get; set; } = null!;
    public string Name { get; set; } = null!;
}

public class CourseRecordDto
{
    public int CourseID { get; set; }
    public string Code { get; set; } = null!;
    public string Name { get; set; } = null!;
    public AcademicLevel Level { get; set; }
    public byte CreditHours { get; set; }
    public ActivityType ActivityType { get; set; }
    public EntityStatus Status { get; set; }
    public CourseRefDto? Prerequisite { get; set; }
    public List<DepartmentCodeNameDto> Departments { get; set; } = new();
    public int EnrolledCount { get; set; }
    public int? LastTermSuccessRate { get; set; }
    public CourseThisTermDto? ThisTerm { get; set; }
}

public class CourseThisTermDto
{
    public int OfferingID { get; set; }
    public string InstructorName { get; set; } = null!;
    public CourseLectureDto Lecture { get; set; } = null!;
    public List<CourseThisTermGroupDto> Groups { get; set; } = new();
}

public class CourseLectureDto
{
    public WeekDay Day { get; set; }
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }
    public string RoomCode { get; set; } = null!;
}

public class CourseThisTermGroupDto
{
    public byte GroupNumber { get; set; }
    public GroupType GroupType { get; set; }
    public string TaName { get; set; } = null!;
    public WeekDay Day { get; set; }
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }
    public string RoomCode { get; set; } = null!;
    public short SeatCapacity { get; set; }
}

public class CourseSaveRequest
{
    public string? Code { get; set; }
    public string? Name { get; set; }
    public AcademicLevel? Level { get; set; }
    public int? CreditHours { get; set; }
    public ActivityType? ActivityType { get; set; }
    public int? PrerequisiteCourseID { get; set; }
    public List<int>? DepartmentIDs { get; set; }
}

// ---------- 9w Add pop-ups (College Admin) ----------
public class StudentCreateRequest : StudentUpdateRequest
{
    public string? NationalID { get; set; }
}

public class StudentCreatedDto : StudentRecordDto
{
    [System.Text.Json.Serialization.JsonPropertyOrder(1000)] // sent last, once, in the 201 answer only
    public string TemporaryPassword { get; set; } = null!;
}

public class InstructorCreateRequest : InstructorUpdateRequest
{
    public string? NationalID { get; set; }
}

public class InstructorCreatedDto : InstructorRecordDto
{
    [System.Text.Json.Serialization.JsonPropertyOrder(1000)] // sent last, once, in the 201 answer only
    public string TemporaryPassword { get; set; } = null!;
}
