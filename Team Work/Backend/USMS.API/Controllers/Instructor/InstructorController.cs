using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using USMS.API.Dtos.Instructors;
using USMS.API.Dtos.Students;
using USMS.API.Infrastructure;
using USMS.API.Services.Instructors;

// Namespace "Instructors" (plural), the same pattern as the Student code.
namespace USMS.API.Controllers.Instructors;

// Every Instructor endpoint (sections 4, 9i to 9m). Wrong role → 403 forbidden.
// An instructor sees only his own offerings and advisees (404 not_found otherwise).
[ApiController]
[Route("api/instructor")]
[Authorize(Roles = Roles.Instructor)]
public class InstructorController : ControllerBase
{
    private const string ViewAdvisees = "instructor.viewAdvisees";

    private readonly InstructorPagesService _pages;
    private readonly InstructorAdvisingService _advising;
    private readonly InstructorAttendanceService _attendance;
    private readonly InstructorGradebookService _gradebook;

    public InstructorController(InstructorPagesService pages, InstructorAdvisingService advising,
        InstructorAttendanceService attendance, InstructorGradebookService gradebook)
    {
        _pages = pages;
        _advising = advising;
        _attendance = attendance;
        _gradebook = gradebook;
    }

    // ---------- Dashboard ----------

    [HttpGet("dashboard")]
    public async Task<ActionResult<InstructorDashboardDto>> Dashboard()
        => Ok(await _pages.GetDashboardAsync());

    // ---------- Advising (instructor.viewAdvisees on all four) ----------

    [HttpGet("advisees")]
    [RequirePermission(ViewAdvisees)]
    public async Task<ActionResult<AdviseesPageDto>> Advisees()
        => Ok(await _advising.GetListAsync());

    [HttpGet("advisees/{studentID:int}")]
    [RequirePermission(ViewAdvisees)]
    public async Task<ActionResult<AdviseeRecordDto>> Advisee(int studentID)
        => Ok(await _advising.GetRecordAsync(studentID));

    [HttpGet("advisees/{studentID:int}/registration-form")]
    [RequirePermission(ViewAdvisees)]
    public async Task<ActionResult<RegistrationFormDto>> AdviseeForm(int studentID)
        => Ok(await _advising.GetFormAsync(studentID));

    [HttpPost("advisees/{studentID:int}/registration-form/decision")]
    [RequirePermission(ViewAdvisees)]
    public async Task<ActionResult<DecisionResponse>> Decide(int studentID, [FromBody] DecisionRequest body)
        => Ok(await _advising.DecideAsync(studentID, body));

    // ---------- Courses and schedule (no permission) ----------

    [HttpGet("courses")]
    public async Task<ActionResult<InstructorCoursesDto>> Courses()
        => Ok(await _pages.GetCoursesAsync());

    [HttpGet("courses/{offeringID:int}")]
    public async Task<ActionResult<CourseDetailsDto>> Course(int offeringID)
        => Ok(await _pages.GetCourseAsync(offeringID));

    [HttpGet("schedule")]
    public async Task<ActionResult<InstructorScheduleDto>> Schedule()
        => Ok(await _pages.GetScheduleAsync());

    // ---------- Attendance ----------

    [HttpGet("attendance/courses")]
    public async Task<ActionResult<AttendanceCoursesDto>> AttendanceCourses()
        => Ok(await _attendance.GetCoursesAsync());

    [HttpGet("offerings/{offeringID:int}/sessions")]
    public async Task<ActionResult<SessionListDto>> Sessions(int offeringID, [FromQuery] int? groupID)
        => Ok(await _attendance.GetSessionsAsync(offeringID, groupID));

    [HttpGet("sessions/{sessionID:int}/roster")]
    public async Task<ActionResult<RosterDto>> Roster(int sessionID)
        => Ok(await _attendance.GetRosterAsync(sessionID));

    [HttpPut("sessions/{sessionID:int}/attendance")]
    [RequirePermission("instructor.recordAttendance")]
    public async Task<ActionResult<RosterDto>> SaveAttendance(int sessionID, [FromBody] SaveAttendanceRequest body)
        => Ok(await _attendance.SaveAsync(sessionID, body));

    // ---------- Gradebook ----------

    [HttpGet("offerings/{offeringID:int}/gradebook")]
    public async Task<ActionResult<GradebookDto>> Gradebook(int offeringID)
        => Ok(await _gradebook.GetAsync(offeringID));

    [HttpPut("offerings/{offeringID:int}/gradebook")]
    [RequirePermission("instructor.enterGrades")]
    public async Task<ActionResult<GradebookDto>> SaveGradebook(int offeringID, [FromBody] SaveGradebookRequest body)
        => Ok(await _gradebook.SaveAsync(offeringID, body));

    [HttpPost("offerings/{offeringID:int}/gradebook/submit")]
    [RequirePermission("instructor.submitGrades")]
    public async Task<ActionResult<SubmitGradebookResponse>> SubmitGradebook(int offeringID)
        => Ok(await _gradebook.SubmitAsync(offeringID));
}
