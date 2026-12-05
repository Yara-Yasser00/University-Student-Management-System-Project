using USMS.Data.Enums;

// Namespace "Students" (plural): "Student" would hide the entity class USMS.Data.Entities.Student.
namespace USMS.API.Dtos.Students;

// ---------- 9c GET /api/student/dashboard ----------
public class StudentDashboardDto
{
    public DashboardStudentDto Student { get; set; } = null!;
    public TermLabelDto Term { get; set; } = null!;
    public DashboardMetricsDto Metrics { get; set; } = null!;
    public List<TodayClassDto> Today { get; set; } = new();
    public NextClassDto? NextClass { get; set; }
    public AdvisorNoteDto? Advisor { get; set; }
    public List<ActivityDto> Activity { get; set; } = new();
}

public class DashboardStudentDto
{
    public string NameEn { get; set; } = null!;
    public AcademicLevel Level { get; set; }
    public string? DepartmentName { get; set; }
    public string CollegeCode { get; set; } = null!;
    public string CollegeNameEn { get; set; } = null!;
}

public class TermLabelDto
{
    public string AcademicYear { get; set; } = null!;
    public TermName TermName { get; set; }
}

public class DashboardMetricsDto
{
    public decimal? CumulativeGPA { get; set; }
    public decimal? GpaChange { get; set; }
    public int? AttendancePercent { get; set; } // null when student.viewAttendance is off
    public int RegisteredCourses { get; set; }
    public int CreditsEarned { get; set; }
    public int GraduationCredits { get; set; }
    public NextExamDto? NextExam { get; set; }
}

public class NextExamDto
{
    public ExamType ExamType { get; set; }
    public DateOnly ExamDate { get; set; }
    public TimeOnly StartTime { get; set; }
    public string CourseCode { get; set; } = null!;
    public string CourseName { get; set; } = null!;
    public string RoomCode { get; set; } = null!;
}

public class TodayClassDto
{
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }
    public string CourseCode { get; set; } = null!;
    public string CourseName { get; set; } = null!;
    public string ActivityType { get; set; } = null!; // Lecture / Section / Lab
    public string InstructorName { get; set; } = null!;
    public string RoomCode { get; set; } = null!;
    public bool IsNow { get; set; }
}

public class NextClassDto
{
    public WeekDay Day { get; set; }
    public bool IsTomorrow { get; set; }
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }
    public string CourseCode { get; set; } = null!;
    public string CourseName { get; set; } = null!;
    public string ActivityType { get; set; } = null!;
    public string InstructorName { get; set; } = null!;
    public string RoomCode { get; set; } = null!;
}

public class AdvisorNoteDto
{
    public string Name { get; set; } = null!;
    public string? Note { get; set; }
}

public class ActivityDto
{
    public string Type { get; set; } = null!; // RegistrationSaved / ExamsPublished / ResultsPublished
    public string Title { get; set; } = null!;
    public string Detail { get; set; } = null!;
    public DateTime OccurredAt { get; set; }
}

// ---------- 9d / 9e GET /api/student/registration ----------
public class RegistrationPageDto
{
    public string Status { get; set; } = null!;
    public DateOnly? OpensAt { get; set; }
    public DateOnly? ClosesAt { get; set; }
    public CreditLimitDto CreditLimit { get; set; } = null!;
    public decimal? CumulativeGPA { get; set; }
    public AcademicLevel Level { get; set; }
    public int TotalRegisteredHours { get; set; }
    public RegistrationStudentDto Student { get; set; } = null!;
    public AdvisorNameDto? Advisor { get; set; }
    public List<RegisteredCourseDto> Registered { get; set; } = new();
    public List<AvailableCourseDto> Available { get; set; } = new();
}

public class CreditLimitDto
{
    public int Max { get; set; }
    public string BandLabel { get; set; } = null!;
}

public class RegistrationStudentDto
{
    public string LoginID { get; set; } = null!;
    public string NameEn { get; set; } = null!;
    public string? DepartmentName { get; set; }
}

public class AdvisorNameDto
{
    public string Name { get; set; } = null!;
}

public class AdvisorContactDto
{
    public string Name { get; set; } = null!;
    public string Email { get; set; } = null!;
}

public class RegisteredCourseDto
{
    public int EnrollmentID { get; set; }
    public int OfferingID { get; set; }
    public string CourseCode { get; set; } = null!;
    public string CourseName { get; set; } = null!;
    public byte CreditHours { get; set; }
    public int? GroupID { get; set; }
    public byte? GroupNumber { get; set; }
    public GroupType? GroupType { get; set; }
}

public class AvailableCourseDto
{
    public int OfferingID { get; set; }
    public string CourseCode { get; set; } = null!;
    public string CourseName { get; set; } = null!;
    public byte CreditHours { get; set; }
    public AcademicLevel Level { get; set; }
    public ActivityType ActivityType { get; set; }
    public LectureSlotDto Lecture { get; set; } = null!;
    public List<GroupSlotDto> Groups { get; set; } = new();
    public int TimesFailed { get; set; }
    public bool IsRegistered { get; set; }
    public int? EnrollmentID { get; set; }
}

public class LectureSlotDto
{
    public WeekDay Day { get; set; }
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }
    public string RoomCode { get; set; } = null!;
    public string InstructorName { get; set; } = null!;
}

public class GroupSlotDto
{
    public int GroupID { get; set; }
    public byte GroupNumber { get; set; }
    public GroupType GroupType { get; set; }
    public WeekDay Day { get; set; }
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }
    public string RoomCode { get; set; } = null!;
    public string TaName { get; set; } = null!;
    public int SeatsLeft { get; set; }
}

public class AddEnrollmentRequest
{
    public int? OfferingID { get; set; }
    public int? GroupID { get; set; }
}

public class AddEnrollmentResponse
{
    public int EnrollmentID { get; set; }
}

public class ChangeGroupRequest
{
    public int? GroupID { get; set; }
}

public class SaveRegistrationResponse
{
    public DateTime SavedAt { get; set; }
    public AdvisorDecision Decision { get; set; }
}

// ---------- 9d GET /api/student/registration-form ----------
public class RegistrationFormDto
{
    public RegistrationFormStudentDto Student { get; set; } = null!;
    public AdvisorContactDto? Advisor { get; set; }
    public decimal? CumulativeGPA { get; set; }
    public int AllowedHours { get; set; }
    public int RegisteredHours { get; set; }
    public List<RegistrationFormCourseDto> Courses { get; set; } = new();
    public AdvisorDecision? Decision { get; set; }
    public string? AdvisorNote { get; set; }
    public DateTime? SavedAt { get; set; }
    public DateTime? DecidedAt { get; set; }
}

public class RegistrationFormStudentDto
{
    public int StudentID { get; set; }
    public string LoginID { get; set; } = null!;
    public string NameEn { get; set; } = null!;
    public AcademicLevel Level { get; set; }
    public string CollegeNameEn { get; set; } = null!;
    public string? DepartmentName { get; set; }
    public string? HeadOfDepartmentName { get; set; }
}

public class RegistrationFormCourseDto
{
    public string CourseCode { get; set; } = null!;
    public string CourseName { get; set; } = null!;
    public byte CreditHours { get; set; }
    public TimeSlotDto Lecture { get; set; } = null!;
    public FormGroupDto? Group { get; set; }
}

public class TimeSlotDto
{
    public WeekDay Day { get; set; }
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }
}

public class FormGroupDto
{
    public byte GroupNumber { get; set; }
    public GroupType GroupType { get; set; }
    public WeekDay Day { get; set; }
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }
}

// ---------- 9f GET /api/student/schedule and /attendance ----------
public class StudentHeaderDto
{
    public string LoginID { get; set; } = null!;
    public string NameEn { get; set; } = null!;
    public string? DepartmentName { get; set; }
    public AcademicLevel Level { get; set; }
}

public class ScheduleDto
{
    public StudentHeaderDto Student { get; set; } = null!;
    public AdvisorContactDto? Advisor { get; set; }
    public DateTime? RegistrationSavedAt { get; set; }
    public List<MeetingDto> Meetings { get; set; } = new();
}

public class MeetingDto
{
    public int OfferingID { get; set; }
    public string CourseCode { get; set; } = null!;
    public string CourseName { get; set; } = null!;
    public string Type { get; set; } = null!; // Lecture / Section / Lab
    public byte? GroupNumber { get; set; }
    public WeekDay Day { get; set; }
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }
    public string RoomCode { get; set; } = null!;
    public string InstructorName { get; set; } = null!;
}

public class AttendancePageDto
{
    public StudentHeaderDto Student { get; set; } = null!;
    public AdvisorNameDto? Advisor { get; set; }
    public List<CourseAttendanceDto> Courses { get; set; } = new();
}

public class CourseAttendanceDto
{
    public int OfferingID { get; set; }
    public string CourseCode { get; set; } = null!;
    public string CourseName { get; set; } = null!;
    public byte CreditHours { get; set; }
    public ActivityType ActivityType { get; set; }
    public int Percent { get; set; }
    public string? Status { get; set; } // Good / Warning / AtRisk / null
    public int Present { get; set; }
    public int Late { get; set; }
    public int Absent { get; set; }
    public int Attended { get; set; }
    public int Total { get; set; }
    public bool Deprived { get; set; } // deprived of the final exam (rules 14 "FCAI bylaw")
    public List<SessionAttendanceDto> Sessions { get; set; } = new();
}

public class SessionAttendanceDto
{
    public string SessionType { get; set; } = null!; // Lecture / Section / Lab
    public byte SessionNumber { get; set; }
    public DateOnly SessionDate { get; set; }
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }
    public AttendanceStatus Status { get; set; }
}

// ---------- 9g GET /api/student/results and /exams ----------
public class ResultsPageDto
{
    public ResultsStudentDto Student { get; set; } = null!;
    public List<ResultsTermDto> Terms { get; set; } = new();
    public List<Dtos.Shared.GradeScaleDto> GradeScale { get; set; } = new();
}

public class ResultsStudentDto
{
    public string LoginID { get; set; } = null!;
    public string NameEn { get; set; } = null!;
    public string? DepartmentName { get; set; }
    public AcademicLevel Level { get; set; }
    public AcademicStatus AcademicStatus { get; set; }
}

public class ResultsTermDto
{
    public int TermID { get; set; }
    public string AcademicYear { get; set; } = null!;
    public TermName TermName { get; set; }
    public bool Published { get; set; }
    public List<ResultCourseDto> Courses { get; set; } = new();
    public int? RegisteredHours { get; set; }
    public int? EarnedHours { get; set; }
    public decimal? SemesterGPA { get; set; }
    public decimal? CumulativeGPA { get; set; }
}

public class ResultCourseDto
{
    public int OfferingID { get; set; }
    public string CourseCode { get; set; } = null!;
    public string CourseName { get; set; } = null!;
    public byte CreditHours { get; set; }
    public decimal TotalScore { get; set; }
    public string Letter { get; set; } = null!;
    public bool Passed { get; set; }
}

public class ExamsPageDto
{
    public ExamsStudentDto Student { get; set; } = null!;
    public List<StudentExamDto> Exams { get; set; } = new();
}

public class ExamsStudentDto
{
    public string LoginID { get; set; } = null!;
    public string NameEn { get; set; } = null!;
}

public class StudentExamDto
{
    public int ExamID { get; set; }
    public int OfferingID { get; set; }
    public string CourseCode { get; set; } = null!;
    public string CourseName { get; set; } = null!;
    public ExamType ExamType { get; set; }
    public DateOnly ExamDate { get; set; }
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }
    public string CommitteeName { get; set; } = null!;
    public string RoomCode { get; set; } = null!;
    public string? SeatNumber { get; set; }
    public bool Completed { get; set; }
    public bool Deprived { get; set; } // true only for the Final of a deprived course
}

// ---------- 9h GET /api/student/transcript ----------
public class TranscriptDto
{
    public TranscriptStudentDto Student { get; set; } = null!;
    public DateOnly IssuedOn { get; set; }
    public List<TranscriptTermDto> Terms { get; set; } = new();
    public decimal? CumulativeGPA { get; set; }
    public int TotalEarnedHours { get; set; }
}

public class TranscriptStudentDto
{
    public string LoginID { get; set; } = null!;
    public string NameEn { get; set; } = null!;
    public string NationalIDMasked { get; set; } = null!;
    public string CollegeName { get; set; } = null!;
    public string? DepartmentName { get; set; }
    public AcademicLevel Level { get; set; }
    public DateOnly EnrollmentDate { get; set; }
}

public class TranscriptTermDto
{
    public int TermID { get; set; }
    public string AcademicYear { get; set; } = null!;
    public TermName TermName { get; set; }
    public List<TranscriptCourseDto> Courses { get; set; } = new();
    public decimal? SemesterGPA { get; set; }
    public decimal? CumulativeGPA { get; set; }
}

public class TranscriptCourseDto
{
    public string CourseCode { get; set; } = null!;
    public string CourseName { get; set; } = null!;
    public byte CreditHours { get; set; }
    public string Letter { get; set; } = null!;
    public bool Passed { get; set; }
}
