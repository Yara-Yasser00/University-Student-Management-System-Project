using USMS.API.Dtos.Shared;
using USMS.API.Dtos.Students;
using USMS.Data.Enums;

namespace USMS.API.Dtos.Colleges;

// ---------- 9r Lecture schedule ----------
public class SchedulePageDto
{
    public TermLabelDto Term { get; set; } = null!;
    public AcademicLevel Level { get; set; }
    public PublicationStatus Status { get; set; }
    public List<LevelStatusDto> LevelStatuses { get; set; } = new();
    public List<ScheduleCourseDto> Courses { get; set; } = new();
    public List<BookingDto> Bookings { get; set; } = new();
}

public class LevelStatusDto
{
    public AcademicLevel Level { get; set; }
    public PublicationStatus Status { get; set; }
}

public class ScheduleCourseDto
{
    public int CourseID { get; set; }
    public string CourseCode { get; set; } = null!;
    public string CourseName { get; set; } = null!;
    public byte CreditHours { get; set; }
    public ActivityType ActivityType { get; set; }
    // Departments the course is offered to; empty = general course.
    public List<int> DepartmentIDs { get; set; } = new();
    public ScheduleOfferingDto? Offering { get; set; }
}

public class ScheduleOfferingDto
{
    public int OfferingID { get; set; }
    public int InstructorStaffID { get; set; }
    public string InstructorName { get; set; } = null!;
    public WeekDay Day { get; set; }
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }
    public string RoomCode { get; set; } = null!;
    public List<ScheduleGroupDto> Groups { get; set; } = new();
}

public class ScheduleGroupDto
{
    public int GroupID { get; set; }
    public byte GroupNumber { get; set; }
    public GroupType GroupType { get; set; }
    public int TaStaffID { get; set; }
    public string TaName { get; set; } = null!;
    public WeekDay Day { get; set; }
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }
    public string RoomCode { get; set; } = null!;
    public short SeatCapacity { get; set; }
}

public class BookingDto
{
    public string Kind { get; set; } = null!; // Lecture / Section / Lab
    public string CourseCode { get; set; } = null!;
    public AcademicLevel Level { get; set; }
    public List<int> DepartmentIDs { get; set; } = new(); // empty = general course
    public byte? GroupNumber { get; set; }
    public WeekDay Day { get; set; }
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }
    public string RoomCode { get; set; } = null!;
    public int StaffID { get; set; }
}

public class OfferingSaveRequest
{
    public int? CourseID { get; set; }
    public int? InstructorStaffID { get; set; }
    public WeekDay? LectureDay { get; set; }
    public TimeOnly? LectureStart { get; set; }
    public string? LectureRoomCode { get; set; }
}

public class GroupSaveRequest
{
    public int? OfferingID { get; set; }
    public int? TaStaffID { get; set; }
    public WeekDay? Day { get; set; }
    public TimeOnly? StartTime { get; set; }
    public string? RoomCode { get; set; }
    public short? SeatCapacity { get; set; }
}

public class PublishResponse
{
    public PublicationStatus Status { get; set; }
    public DateTime? PublishedAt { get; set; }
}

// ---------- 9r Registration period ----------
public class RegistrationPeriodDto
{
    public TermLabelDto Term { get; set; } = null!;
    public DateOnly? OpensAt { get; set; }
    public DateOnly? ClosesAt { get; set; }
    public ManualOverride ManualOverride { get; set; }
    public string Status { get; set; } = null!;
    public int? DaysUntilChange { get; set; }
    public List<LevelProgressDto> Progress { get; set; } = new();
}

public class LevelProgressDto
{
    public AcademicLevel Level { get; set; }
    public int Registered { get; set; }
    public int Total { get; set; }
}

public class RegistrationPeriodRequest
{
    public DateOnly? OpensAt { get; set; }
    public DateOnly? ClosesAt { get; set; }
}

// ---------- 9r Academic rules ----------
public class RulesDto
{
    public LevelProgressionDto LevelProgression { get; set; } = null!;
    public List<CreditLoadDto> CreditLoad { get; set; } = new();
    public AttendanceRulesDto Attendance { get; set; } = null!;
}

public class LevelProgressionDto
{
    public int SophomoreCredits { get; set; }
    public int JuniorCredits { get; set; }
    public int SeniorCredits { get; set; }
    public int GraduationCredits { get; set; }
}

public class CreditLoadDto
{
    public int RuleID { get; set; }
    public decimal MinGpa { get; set; }
    public decimal MaxGpa { get; set; }
    public int MaxCreditHours { get; set; }
}

public class AttendanceRulesDto
{
    public int WarningPercent { get; set; }
    public int DeprivationPercent { get; set; }
}

public class RulesUpdateRequest
{
    public LevelProgressionRequest? LevelProgression { get; set; }
    public List<CreditLoadRequest>? CreditLoad { get; set; }
    public AttendanceRulesRequest? Attendance { get; set; }
}

public class LevelProgressionRequest
{
    public int? SophomoreCredits { get; set; }
    public int? JuniorCredits { get; set; }
    public int? SeniorCredits { get; set; }
    public int? GraduationCredits { get; set; }
}

public class CreditLoadRequest
{
    public int? RuleID { get; set; }
    public int? MaxCreditHours { get; set; }
}

public class AttendanceRulesRequest
{
    public int? WarningPercent { get; set; }
    public int? DeprivationPercent { get; set; }
}

// ---------- 9s Exams ----------
public class ExamsAdminPageDto
{
    public TermLabelDto Term { get; set; } = null!;
    public ExamType Type { get; set; }
    public PublicationStatus Status { get; set; }
    public Dictionary<string, PublicationStatus> Statuses { get; set; } = new();
    public List<AdminExamDto> Exams { get; set; } = new();
    public List<ExamConflictDto> Conflicts { get; set; } = new();
}

public class AdminExamDto
{
    public int ExamID { get; set; }
    public int OfferingID { get; set; }
    public string CourseCode { get; set; } = null!;
    public string CourseName { get; set; } = null!;
    public AcademicLevel Level { get; set; }
    public DateOnly ExamDate { get; set; }
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }
    public string RoomCode { get; set; } = null!;
    public short RoomCapacity { get; set; }
    public int RegisteredCount { get; set; }
    public string CommitteeName { get; set; } = null!;
    public int HeadStaffID { get; set; }
    public string HeadName { get; set; } = null!;
    public bool SeatsAssigned { get; set; }
    public bool Completed { get; set; }      // exam date + end time reached (Cairo time), as in the student exams
}

public class ExamConflictDto
{
    public string Type { get; set; } = null!;
    public string First { get; set; } = null!;
    public string? Second { get; set; }
    public DateOnly Date { get; set; }
    public TimeOnly From { get; set; }
    public TimeOnly To { get; set; }
    public string Message { get; set; } = null!;
}

public class ExamSaveRequest
{
    public int? OfferingID { get; set; }
    public ExamType? ExamType { get; set; }
    public DateOnly? ExamDate { get; set; }
    public TimeOnly? StartTime { get; set; }
    public TimeOnly? EndTime { get; set; }
    public string? RoomCode { get; set; }
    public string? CommitteeName { get; set; }
    public int? HeadStaffID { get; set; }
}

public class SeatsRequest
{
    public List<int>? ExamIDs { get; set; }
}

public class SeatsResponse
{
    public int AssignedCount { get; set; }
}

// ---------- 9s Results ----------
public class ResultsListDto
{
    public TermLabelDto Term { get; set; } = null!;
    public ResultCountsDto Counts { get; set; } = null!;
    public List<ResultListItemDto> Items { get; set; } = new();
}

public class ResultCountsDto
{
    public int Draft { get; set; }
    public int Submitted { get; set; }
    public int Approved { get; set; }
    public int Returned { get; set; }
    public int Published { get; set; }
}

public class ResultListItemDto
{
    public int OfferingID { get; set; }
    public string CourseCode { get; set; } = null!;
    public string CourseName { get; set; } = null!;
    public AcademicLevel Level { get; set; }
    public string InstructorName { get; set; } = null!;
    public int StudentCount { get; set; }
    public int? PassRate { get; set; }
    public ResultStatus Status { get; set; }
}

public class ResultDetailDto
{
    public TermLabelDto Term { get; set; } = null!;
    public ResultCourseHeaderDto Course { get; set; } = null!;
    public string InstructorName { get; set; } = null!;
    public ResultStatus Status { get; set; }
    public string? ReturnReason { get; set; }
    public MarkLimitsDto Limits { get; set; } = null!;
    public ResultSummaryDto Summary { get; set; } = null!;
    public List<ResultStudentDto> Students { get; set; } = new();
    public List<CorrectionDto> Corrections { get; set; } = new();
}

public class ResultCourseHeaderDto
{
    public int OfferingID { get; set; }
    public string CourseCode { get; set; } = null!;
    public string CourseName { get; set; } = null!;
    public AcademicLevel Level { get; set; }
    public byte CreditHours { get; set; }
}

public class ResultSummaryDto
{
    public int Passed { get; set; }
    public int Failed { get; set; }
    public int SuccessRate { get; set; }
    public int Incomplete { get; set; }
}

public class ResultStudentDto
{
    public int EnrollmentID { get; set; }
    public int StudentID { get; set; }
    public string LoginID { get; set; } = null!;
    public string NameEn { get; set; } = null!;
    public Instructors.MarksDto Marks { get; set; } = null!;
    public decimal? Total { get; set; }
    public string? Letter { get; set; }
    public string? Result { get; set; } // Passed / Failed / null
    public bool Deprived { get; set; }
}

public class CorrectionDto
{
    public int CorrectionID { get; set; }
    public string StudentNameEn { get; set; } = null!;
    public GradeComponent Component { get; set; }
    public decimal? OldMark { get; set; }
    public decimal NewMark { get; set; }
    public string Reason { get; set; } = null!;
    public string CorrectedByName { get; set; } = null!;
    public DateTime CorrectedAt { get; set; }
}

public class ReturnRequest
{
    public string? Reason { get; set; }
}

public class CorrectionRequest
{
    public int? EnrollmentID { get; set; }
    public string? Reason { get; set; }
    public List<CorrectionChangeRequest>? Changes { get; set; }
}

public class CorrectionChangeRequest
{
    public GradeComponent? Component { get; set; }
    public decimal? NewMark { get; set; }
}

// ---------- 9s Statistics ----------
public class StatisticsDto
{
    public StatisticsTermDto Term { get; set; } = null!;
    public int AssessedTotal { get; set; }
    public List<DivisionStatDto> ByDivision { get; set; } = new();
    public List<LevelStatDto> ByLevel { get; set; } = new();
    public List<FailureCourseDto> TopFailureCourses { get; set; } = new();
}

public class StatisticsTermDto
{
    public int TermID { get; set; }
    public string AcademicYear { get; set; } = null!;
    public TermName TermName { get; set; }
}

public class DivisionStatDto
{
    public int? DepartmentID { get; set; }
    public string? DepartmentName { get; set; }
    public int Assessed { get; set; }
    public int Passed { get; set; }
    public int Failed { get; set; }
    public int SuccessRate { get; set; }
}

public class LevelStatDto
{
    public AcademicLevel Level { get; set; }
    public int Assessed { get; set; }
    public int Passed { get; set; }
    public int Failed { get; set; }
    public int SuccessRate { get; set; }
}

public class FailureCourseDto
{
    public int CourseID { get; set; }
    public string CourseCode { get; set; } = null!;
    public string CourseName { get; set; } = null!;
    public AcademicLevel Level { get; set; }
    public int FailureRate { get; set; }
}
