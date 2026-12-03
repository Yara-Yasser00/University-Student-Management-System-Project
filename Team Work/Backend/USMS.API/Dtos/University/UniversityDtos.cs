using USMS.API.Dtos.Students;
using USMS.Data.Enums;

// Namespace "Universities" (plural), the same pattern as the other role folders.
namespace USMS.API.Dtos.Universities;

// ---------- 9t GET /api/university/dashboard ----------
public class UniversityDashboardDto
{
    public AdminNameOnlyDto Admin { get; set; } = null!;
    public TermLabelDto Term { get; set; } = null!;
    public UniversityTotalsDto Totals { get; set; } = null!;
    public List<CollegeCardDto> Colleges { get; set; } = new();
    public List<UniversityAttentionDto> NeedsAttention { get; set; } = new();
}

public class AdminNameOnlyDto
{
    public string NameEn { get; set; } = null!;
}

public class UniversityTotalsDto
{
    public int Colleges { get; set; }
    public int ActiveColleges { get; set; }
    public int Students { get; set; }
    public int Instructors { get; set; }
    public int Courses { get; set; }
}

public class CollegeCardDto
{
    public string CollegeCode { get; set; } = null!;
    public string NameEn { get; set; } = null!;
    public EntityStatus Status { get; set; }
    public string? AdminName { get; set; }
    public int Students { get; set; }
    public int Instructors { get; set; }
    public int Departments { get; set; }
    public int? SuccessRate { get; set; }
    public string? RegistrationStatus { get; set; }
}

public class UniversityAttentionDto
{
    public string Type { get; set; } = null!;
    public string? CollegeCode { get; set; }
    public int? Count { get; set; }
    public string Message { get; set; } = null!;
}

// ---------- 9t Colleges ----------
public class CollegeListItemDto
{
    public string CollegeCode { get; set; } = null!;
    public string NameEn { get; set; } = null!;
    public string? DeanName { get; set; }
    public string? AdminName { get; set; }
    public int DepartmentCount { get; set; }
    public int StudentCount { get; set; }
    public EntityStatus Status { get; set; }
}

public class CollegeRecordDto
{
    public string CollegeCode { get; set; } = null!;
    public string NameEn { get; set; } = null!;
    public string NameAr { get; set; } = null!;
    public short EstablishedYear { get; set; }
    public EntityStatus Status { get; set; }
    public int? DeanStaffID { get; set; }
    public string? DeanName { get; set; }
    public CollegeAdminCardDto? Admin { get; set; }
    public CollegeRecordMetricsDto Metrics { get; set; } = null!;
    public int GeneralDivisionCount { get; set; }
    public List<DepartmentStudentsDto> StudentsByDepartment { get; set; } = new();
    public List<LevelStudentsDto> StudentsByLevel { get; set; } = new();
    public TermStatusDto TermStatus { get; set; } = null!;
    public CollegeSuccessRateDto? SuccessRate { get; set; }
}

public class CollegeAdminCardDto
{
    public int AdminID { get; set; }
    public string LoginID { get; set; } = null!;
    public string NameEn { get; set; } = null!;
    public string Email { get; set; } = null!;
    public string Mobile { get; set; } = null!;
}

public class CollegeRecordMetricsDto
{
    public int Students { get; set; }
    public int Instructors { get; set; }
    public int Courses { get; set; }
    public int Departments { get; set; }
}

public class DepartmentStudentsDto
{
    public int DepartmentID { get; set; }
    public string Name { get; set; } = null!;
    public int Count { get; set; }
}

public class LevelStudentsDto
{
    public AcademicLevel Level { get; set; }
    public int Count { get; set; }
}

public class TermStatusDto
{
    public TermRegistrationDto? Registration { get; set; }
    public int UnpublishedScheduleLevels { get; set; }
    public TermExamsDto Exams { get; set; } = null!;
    public int ResultsAwaitingApproval { get; set; }
}

public class TermRegistrationDto
{
    public string Status { get; set; } = null!;
    public int? DaysUntilChange { get; set; }
}

public class TermExamsDto
{
    public PublicationStatus? Midterm { get; set; }
    public PublicationStatus? Final { get; set; }
}

public class CollegeSuccessRateDto
{
    public int Percent { get; set; }
    public int Assessed { get; set; }
    public int Passed { get; set; }
    public int Failed { get; set; }
}

public class CollegeUpdateRequest
{
    public string? NameEn { get; set; }
    public string? NameAr { get; set; }
    public int? EstablishedYear { get; set; }
    public int? DeanStaffID { get; set; }
    public int? AdminID { get; set; }
}

public class CollegeInstructorDto
{
    public int StaffID { get; set; }
    public string NameEn { get; set; } = null!;
}

// ---------- 9u College Admins ----------
public class CollegeAdminListItemDto
{
    public int AdminID { get; set; }
    public string LoginID { get; set; } = null!;
    public string NameEn { get; set; } = null!;
    public string CollegeCode { get; set; } = null!;
    public string CollegeNameEn { get; set; } = null!;
    public string Email { get; set; } = null!;
    public string Mobile { get; set; } = null!;
    public DateTime? LastSignInAt { get; set; }
    public EntityStatus Status { get; set; }
}

public class CollegeAdminRecordDto
{
    public int AdminID { get; set; }
    public string LoginID { get; set; } = null!;
    public string NameEn { get; set; } = null!;
    public string NameAr { get; set; } = null!;
    public string Email { get; set; } = null!;
    public string Mobile { get; set; } = null!;
    public EntityStatus Status { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? LastSignInAt { get; set; }
    public AdminCollegeScopeDto College { get; set; } = null!;
    public EnabledTotalDto Permissions { get; set; } = null!;
    public List<ActivityItemDto> RecentActivity { get; set; } = new();
}

public class AdminCollegeScopeDto
{
    public string CollegeCode { get; set; } = null!;
    public string NameEn { get; set; } = null!;
    public string? DeanName { get; set; }
    public int Students { get; set; }
    public int Instructors { get; set; }
    public int Departments { get; set; }
}

public class EnabledTotalDto
{
    public int Enabled { get; set; }
    public int Total { get; set; }
}

public class ActivityItemDto
{
    public string Type { get; set; } = null!; // ResultsApproved / ResultsPublished / GradeCorrected
    public string CourseCode { get; set; } = null!;
    public DateTime OccurredAt { get; set; }
}

public class CollegeAdminUpdateRequest
{
    public string? NameEn { get; set; }
    public string? NameAr { get; set; }
    public string? Mobile { get; set; }
    public string? CollegeCode { get; set; }
}

// ---------- 9u Statistics ----------
public class UniversityStatisticsDto
{
    public UniversityStatsTermDto Term { get; set; } = null!;
    public StatsTotalsDto Totals { get; set; } = null!;
    public List<CollegeStatDto> ByCollege { get; set; } = new();
    public List<LevelStudentsRateDto> ByLevel { get; set; } = new();
    public List<UniversityFailureCourseDto> TopFailureCourses { get; set; } = new();
}

public class UniversityStatsTermDto
{
    public int TermID { get; set; }
    public string AcademicYear { get; set; } = null!;
    public TermName TermName { get; set; }
}

public class StatsTotalsDto
{
    public int Assessed { get; set; }
    public int Passed { get; set; }
    public int Failed { get; set; }
    public int SuccessRate { get; set; }
}

public class CollegeStatDto
{
    public string CollegeCode { get; set; } = null!;
    public string CollegeNameEn { get; set; } = null!;
    public int Students { get; set; }
    public int Assessed { get; set; }
    public int Passed { get; set; }
    public int Failed { get; set; }
    public int SuccessRate { get; set; }
}

public class LevelStudentsRateDto
{
    public AcademicLevel Level { get; set; }
    public int Students { get; set; }
    public int SuccessRate { get; set; }
}

public class UniversityFailureCourseDto
{
    public string CollegeCode { get; set; } = null!;
    public string CollegeNameEn { get; set; } = null!;
    public string CourseCode { get; set; } = null!;
    public string CourseName { get; set; } = null!;
    public int FailureRate { get; set; }
}

// ---------- 9u Permissions ----------
public class PermissionsPageDto
{
    public List<PermissionRowDto> Permissions { get; set; } = new();
    public List<RoleSummaryDto> Summary { get; set; } = new();
}

public class PermissionRowDto
{
    public string PermissionKey { get; set; } = null!;
    public UserRole Role { get; set; }
    public string GroupName { get; set; } = null!;
    public string Label { get; set; } = null!;
    public string? Description { get; set; }
    public bool DefaultOn { get; set; }
    public bool IsLocked { get; set; }
    public bool IsEnabled { get; set; }
    public string? Requires { get; set; }
}

public class RoleSummaryDto
{
    public UserRole Role { get; set; }
    public int Enabled { get; set; }
    public int Total { get; set; }
}

public class PermissionsUpdateRequest
{
    public List<PermissionChangeRequest>? Changes { get; set; }
}

public class PermissionChangeRequest
{
    public string? PermissionKey { get; set; }
    public bool? IsEnabled { get; set; }
}

public class ChangeLogItemDto
{
    public int ChangeID { get; set; }
    public DateTime ChangedAt { get; set; }
    public string ChangedByName { get; set; } = null!;
    public UserRole Role { get; set; }
    public string PermissionKey { get; set; } = null!;
    public string PermissionLabel { get; set; } = null!;
    public bool NewIsEnabled { get; set; }
}

// ---------- 9w Add pop-ups (University Admin) ----------
public class CollegeAdminCreateRequest : CollegeAdminUpdateRequest
{
    public string? NationalID { get; set; }
}

public class CollegeAdminCreatedDto : CollegeAdminRecordDto
{
    [System.Text.Json.Serialization.JsonPropertyOrder(1000)] // sent last, once, in the 201 answer only
    public string TemporaryPassword { get; set; } = null!;
}

public class CollegeCreateRequest
{
    public string? CollegeCode { get; set; }
    public string? NameEn { get; set; }
    public string? NameAr { get; set; }
    public int? EstablishedYear { get; set; }
    public int? AdminID { get; set; }
}
