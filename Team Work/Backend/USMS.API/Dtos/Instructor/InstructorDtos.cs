using USMS.API.Dtos.Shared;
using USMS.API.Dtos.Students;
using USMS.Data.Enums;

// Namespace "Instructors" (plural), the same pattern as the Student code.
namespace USMS.API.Dtos.Instructors;

// ---------- 9i GET /api/instructor/dashboard ----------
public class InstructorDashboardDto
{
    public DashboardInstructorDto Instructor { get; set; } = null!;
    public TermLabelDto Term { get; set; } = null!;
    public List<TodayLectureDto> Today { get; set; } = new();
    public InstructorMetricsDto Metrics { get; set; } = null!;
    public PulseDto Pulse { get; set; } = null!;
    public List<UpcomingExamDto> UpcomingExams { get; set; } = new();
}

public class DashboardInstructorDto
{
    public string NameEn { get; set; } = null!;
    public AcademicRank AcademicRank { get; set; }
    public string DepartmentName { get; set; } = null!;
    public string CollegeCode { get; set; } = null!;
    public string CollegeNameEn { get; set; } = null!;
}

public class TodayLectureDto
{
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }
    public string CourseCode { get; set; } = null!;
    public string CourseName { get; set; } = null!;
    public AcademicLevel Level { get; set; }
    public string RoomCode { get; set; } = null!;
    public int StudentCount { get; set; }
    public bool IsNow { get; set; }
}

public class InstructorMetricsDto
{
    public List<CourseCodeDto> ActiveCourses { get; set; } = new();
    public int AdviseeCount { get; set; }
    public int FollowUpCount { get; set; }
    public int PendingGradeEntries { get; set; }
    public int PendingGradeCourses { get; set; }
    public NextLectureDto? NextLecture { get; set; }
}

public class CourseCodeDto
{
    public string CourseCode { get; set; } = null!;
}

public class NextLectureDto
{
    public TimeOnly StartTime { get; set; }
    public string CourseName { get; set; } = null!;
    public string RoomCode { get; set; } = null!;
}

public class PulseDto
{
    public int LowAttendanceCount { get; set; }
    public int LowGpaCount { get; set; }
    public int NotRegisteredCount { get; set; }
}

public class UpcomingExamDto
{
    public ExamType ExamType { get; set; }
    public DateOnly ExamDate { get; set; }
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }
    public string RoomCode { get; set; } = null!;
    public string CourseCode { get; set; } = null!;
    public string CourseName { get; set; } = null!;
    public AcademicLevel Level { get; set; }
}

// ---------- 9j Advising ----------
public class AdviseesPageDto
{
    public TermLabelDto Term { get; set; } = null!;
    public int RequiredHours { get; set; }
    // Keys are the level names (Freshman, Sophomore, Junior, Senior).
    public Dictionary<string, int> LevelCounts { get; set; } = new();
    public List<AdviseeRowDto> Advisees { get; set; } = new();
}

public class AdviseeRowDto
{
    public int StudentID { get; set; }
    public string LoginID { get; set; } = null!;
    public string NameEn { get; set; } = null!;
    public AcademicLevel Level { get; set; }
    public string? DepartmentName { get; set; }
    public decimal? CumulativeGPA { get; set; }
    public int EarnedHours { get; set; }
    public int? AttendancePercent { get; set; }
    public string? AttendanceStatus { get; set; }
    public bool Registered { get; set; }
}

public class AdviseeRecordDto
{
    public TermLabelDto Term { get; set; } = null!;
    public AdviseeStudentDto Student { get; set; } = null!;
    public ProgressDto Progress { get; set; } = null!;
    public decimal? CumulativeGPA { get; set; }
    public AdviseeRegistrationDto Registration { get; set; } = null!;
    public AttendanceSummaryDto Attendance { get; set; } = null!;
    public List<AdviseeCourseDto> CurrentCourses { get; set; } = new();
    public List<PreviousTermDto> PreviousTerms { get; set; } = new();
}

public class AdviseeStudentDto
{
    public int StudentID { get; set; }
    public string LoginID { get; set; } = null!;
    public string NameEn { get; set; } = null!;
    public AcademicLevel Level { get; set; }
    public string? DepartmentName { get; set; }
    public string CollegeNameEn { get; set; } = null!;
    public AcademicStatus AcademicStatus { get; set; }
}

public class ProgressDto
{
    public int EarnedHours { get; set; }
    public int RequiredHours { get; set; }
    public int Percent { get; set; }
}

public class AdviseeRegistrationDto
{
    public bool Registered { get; set; }
    public int TotalRegisteredHours { get; set; }
    public int AllowedHours { get; set; }
}

public class AttendanceSummaryDto
{
    public int? Percent { get; set; }
    public string? Status { get; set; }
}

public class AdviseeCourseDto
{
    public string CourseCode { get; set; } = null!;
    public string CourseName { get; set; } = null!;
    public byte CreditHours { get; set; }
    public GroupType? GroupType { get; set; }
    public byte? GroupNumber { get; set; }
    public int? AttendancePercent { get; set; }
    public string? AttendanceStatus { get; set; }
    public bool Deprived { get; set; }
}

public class PreviousTermDto
{
    public string AcademicYear { get; set; } = null!;
    public TermName TermName { get; set; }
    public List<TranscriptCourseDto> Courses { get; set; } = new();
    public decimal? SemesterGPA { get; set; }
}

public class DecisionRequest
{
    public string? Decision { get; set; }
    public string? Note { get; set; }
}

public class DecisionResponse
{
    public AdvisorDecision Decision { get; set; }
    public string? AdvisorNote { get; set; }
    public DateTime? DecidedAt { get; set; }
}

// ---------- 9l Courses and schedule ----------
public class InstructorCoursesDto
{
    public TermLabelDto Term { get; set; } = null!;
    public List<InstructorCourseCardDto> Courses { get; set; } = new();
}

public class InstructorCourseCardDto
{
    public int OfferingID { get; set; }
    public string CourseCode { get; set; } = null!;
    public string CourseName { get; set; } = null!;
    public byte CreditHours { get; set; }
    public AcademicLevel Level { get; set; }
    public string? DepartmentName { get; set; }
    public int EnrolledCount { get; set; }
    public int? AttendancePercent { get; set; }
    public LectureRoomSlotDto Lecture { get; set; } = null!;
    public GroupType? GroupType { get; set; }
    public int GroupCount { get; set; }
    public string? AssistantName { get; set; }
}

public class LectureRoomSlotDto
{
    public WeekDay Day { get; set; }
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }
    public string RoomCode { get; set; } = null!;
}

public class CourseDetailsDto
{
    public TermLabelDto Term { get; set; } = null!;
    public CourseHeaderDto Course { get; set; } = null!;
    public LectureSlotDto Lecture { get; set; } = null!;
    public GroupType? GroupType { get; set; }
    public List<CourseGroupDto> Groups { get; set; } = new();
    public int EnrolledCount { get; set; }
    public List<CourseStudentDto> Students { get; set; } = new();
}

public class CourseHeaderDto
{
    public int OfferingID { get; set; }
    public string CourseCode { get; set; } = null!;
    public string CourseName { get; set; } = null!;
    public byte CreditHours { get; set; }
    public AcademicLevel Level { get; set; }
    public string? DepartmentName { get; set; }
}

public class CourseGroupDto
{
    public byte GroupNumber { get; set; }
    public WeekDay Day { get; set; }
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }
    public string RoomCode { get; set; } = null!;
    public string AssistantName { get; set; } = null!;
    public int StudentCount { get; set; }
}

public class CourseStudentDto
{
    public int StudentID { get; set; }
    public string LoginID { get; set; } = null!;
    public string NameEn { get; set; } = null!;
    public AcademicLevel Level { get; set; }
    public string? DepartmentName { get; set; }
    public byte? GroupNumber { get; set; }
    public decimal? CumulativeGPA { get; set; }
    public int? AttendancePercent { get; set; }
    public string? AttendanceStatus { get; set; }
    public bool Deprived { get; set; }
}

public class InstructorScheduleDto
{
    public TermLabelDto Term { get; set; } = null!;
    public ScheduleInstructorDto Instructor { get; set; } = null!;
    public List<ScheduleLectureDto> Lectures { get; set; } = new();
}

public class ScheduleInstructorDto
{
    public string NameEn { get; set; } = null!;
    public string LoginID { get; set; } = null!;
    public string DepartmentName { get; set; } = null!;
    public AcademicRank AcademicRank { get; set; }
}

public class ScheduleLectureDto
{
    public int OfferingID { get; set; }
    public string CourseCode { get; set; } = null!;
    public string CourseName { get; set; } = null!;
    public AcademicLevel Level { get; set; }
    public WeekDay Day { get; set; }
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }
    public string RoomCode { get; set; } = null!;
}

// ---------- 9m Attendance ----------
public class AttendanceCoursesDto
{
    public TermLabelDto Term { get; set; } = null!;
    public List<AttendanceCourseDto> Courses { get; set; } = new();
}

public class AttendanceCourseDto
{
    public int OfferingID { get; set; }
    public string CourseCode { get; set; } = null!;
    public string CourseName { get; set; } = null!;
    public AcademicLevel Level { get; set; }
    public LectureRoomSlotDto Lecture { get; set; } = null!;
    public GroupType? GroupType { get; set; }
    public List<AttendanceGroupDto> Groups { get; set; } = new();
    public ResultStatus ResultStatus { get; set; }
}

public class AttendanceGroupDto
{
    public int GroupID { get; set; }
    public byte GroupNumber { get; set; }
    public WeekDay Day { get; set; }
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }
    public string RoomCode { get; set; } = null!;
}

public class SessionListDto
{
    public List<SessionItemDto> Sessions { get; set; } = new();
}

public class SessionItemDto
{
    public int SessionID { get; set; }
    public byte SessionNumber { get; set; }
    public DateOnly Date { get; set; }
    public string State { get; set; } = null!; // Completed / Current / Upcoming
}

public class RosterDto
{
    public RosterSessionDto Session { get; set; } = null!;
    public List<RosterStudentDto> Students { get; set; } = new();
}

public class RosterSessionDto
{
    public int SessionID { get; set; }
    public byte SessionNumber { get; set; }
    public DateOnly Date { get; set; }
    public string State { get; set; } = null!;
    public string ActivityType { get; set; } = null!; // Lecture / Section / Lab
    public byte? GroupNumber { get; set; }
}

public class RosterStudentDto
{
    public int EnrollmentID { get; set; }
    public int StudentID { get; set; }
    public string LoginID { get; set; } = null!;
    public string NameEn { get; set; } = null!;
    public byte? GroupNumber { get; set; }
    public AttendanceStatus? Status { get; set; }
}

public class SaveAttendanceRequest
{
    public List<AttendanceRecordRequest>? Records { get; set; }
}

public class AttendanceRecordRequest
{
    public int? EnrollmentID { get; set; }
    public AttendanceStatus? Status { get; set; }
}

// ---------- 9m Gradebook ----------
public class GradebookDto
{
    public TermLabelDto Term { get; set; } = null!;
    public GradebookCourseDto Course { get; set; } = null!;
    public ResultStatus Status { get; set; }
    public string? ReturnReason { get; set; }
    public GroupType? GroupType { get; set; }
    public List<GroupNumberDto> Groups { get; set; } = new();
    public MarkLimitsDto Limits { get; set; } = null!;
    public List<GradeScaleDto> GradeScale { get; set; } = new();
    public List<GradebookStudentDto> Students { get; set; } = new();
}

public class GradebookCourseDto
{
    public int OfferingID { get; set; }
    public string CourseCode { get; set; } = null!;
    public string CourseName { get; set; } = null!;
    public AcademicLevel Level { get; set; }
}

public class GroupNumberDto
{
    public byte GroupNumber { get; set; }
}

public class GradebookStudentDto
{
    public int EnrollmentID { get; set; }
    public int StudentID { get; set; }
    public string LoginID { get; set; } = null!;
    public string NameEn { get; set; } = null!;
    public byte? GroupNumber { get; set; }
    public MarksDto Marks { get; set; } = null!;
    public bool Deprived { get; set; }
    public string? Letter { get; set; } // null until every mark the course uses is entered; F when deprived
    public bool? Passed { get; set; } // null until every mark the course uses is entered
}

public class MarksDto
{
    public decimal? Attendance { get; set; }
    public decimal? Practical { get; set; }
    public decimal? Midterm { get; set; }
    public decimal? Oral { get; set; }
    public decimal? Final { get; set; }
}

public class SaveGradebookRequest
{
    public List<MarkRowRequest>? Marks { get; set; }
}

public class MarkRowRequest
{
    public int? EnrollmentID { get; set; }
    public decimal? Attendance { get; set; }
    public decimal? Practical { get; set; }
    public decimal? Midterm { get; set; }
    public decimal? Oral { get; set; }
    public decimal? Final { get; set; }
}

public class SubmitGradebookResponse
{
    public ResultStatus Status { get; set; }
}
