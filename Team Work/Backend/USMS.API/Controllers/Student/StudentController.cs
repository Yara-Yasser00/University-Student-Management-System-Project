using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using USMS.API.Dtos.Students;
using USMS.API.Infrastructure;
using USMS.API.Services.Students;

// Namespace "Students" (plural): "Student" would hide the entity class USMS.Data.Entities.Student.
namespace USMS.API.Controllers.Students;

// Every Student endpoint (sections 3, 9c to 9h). Wrong role → 403 forbidden.
[ApiController]
[Route("api/student")]
[Authorize(Roles = Roles.Student)]
public class StudentController : ControllerBase
{
    private const string RegisterCourses = "student.registerCourses";

    private readonly StudentPagesService _pages;
    private readonly StudentRegistrationService _registration;

    public StudentController(StudentPagesService pages, StudentRegistrationService registration)
    {
        _pages = pages;
        _registration = registration;
    }

    // ---------- Dashboard ----------

    [HttpGet("dashboard")]
    public async Task<ActionResult<StudentDashboardDto>> Dashboard()
        => Ok(await _pages.GetDashboardAsync());

    // ---------- Registration ----------

    [HttpGet("registration")]
    public async Task<ActionResult<RegistrationPageDto>> Registration()
        => Ok(await _registration.GetPageAsync());

    [HttpPost("registration/enrollments")]
    [RequirePermission(RegisterCourses)]
    [ProducesResponseType<AddEnrollmentResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ErrorResponse>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ErrorResponse>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ErrorResponse>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<AddEnrollmentResponse>> AddEnrollment([FromBody] AddEnrollmentRequest body)
        => StatusCode(StatusCodes.Status201Created, await _registration.AddAsync(body));

    [HttpDelete("registration/enrollments/{enrollmentID:int}")]
    [RequirePermission(RegisterCourses)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> RemoveEnrollment(int enrollmentID)
    {
        await _registration.RemoveAsync(enrollmentID);
        return NoContent();
    }

    [HttpPut("registration/enrollments/{enrollmentID:int}/group")]
    [RequirePermission(RegisterCourses)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> ChangeGroup(int enrollmentID, [FromBody] ChangeGroupRequest body)
    {
        await _registration.ChangeGroupAsync(enrollmentID, body);
        return Ok();
    }

    [HttpPost("registration/save")]
    [RequirePermission(RegisterCourses)]
    public async Task<ActionResult<SaveRegistrationResponse>> Save()
        => Ok(await _registration.SaveAsync());

    // student.printRegistration does not block this read; it only locks the Print button in the UI.
    [HttpGet("registration-form")]
    public async Task<ActionResult<RegistrationFormDto>> RegistrationForm()
        => Ok(await _registration.GetFormAsync());

    // ---------- Schedule and attendance ----------

    [HttpGet("schedule")]
    [RequirePermission("student.viewSchedule")]
    public async Task<ActionResult<ScheduleDto>> Schedule()
        => Ok(await _pages.GetScheduleAsync());

    [HttpGet("attendance")]
    [RequirePermission("student.viewAttendance")]
    public async Task<ActionResult<AttendancePageDto>> Attendance()
        => Ok(await _pages.GetAttendanceAsync());

    // ---------- Results and exams ----------

    [HttpGet("results")]
    [RequirePermission("student.viewGrades")]
    public async Task<ActionResult<ResultsPageDto>> Results()
        => Ok(await _pages.GetResultsAsync());

    [HttpGet("exams")]
    [RequirePermission("student.viewExams")]
    public async Task<ActionResult<ExamsPageDto>> Exams()
        => Ok(await _pages.GetExamsAsync());

    // ---------- Transcript ----------

    // 200 even when student.downloadTranscript is off (9h point 5).
    [HttpGet("transcript")]
    public async Task<ActionResult<TranscriptDto>> Transcript()
        => Ok(await _pages.GetTranscriptAsync());
}
