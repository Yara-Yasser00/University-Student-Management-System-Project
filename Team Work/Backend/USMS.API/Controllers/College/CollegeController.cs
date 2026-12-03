using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using USMS.API.Dtos.Colleges;
using USMS.API.Infrastructure;
using USMS.API.Services.Colleges;
using USMS.Data.Enums;

// Namespace "Colleges" (plural), the same pattern as the Student and Instructor code.
namespace USMS.API.Controllers.Colleges;

// College Admin endpoints, part A (9n to 9q, 9w). The college comes from the token.
// Reads are open to the College Admin of the college; permissions protect writes (9n, Q1).
// Wrong role → 403 forbidden.
[ApiController]
[Route("api/college")]
[Authorize(Roles = Roles.CollegeAdmin)]
public class CollegeController : ControllerBase
{
    private const string ManageStudents = "college.manageStudents";
    private const string ManageInstructors = "college.manageInstructors";
    private const string ManageDepartments = "college.manageDepartments";
    private const string ManageCourses = "college.manageCourses";

    private readonly CollegeDashboardService _dashboard;
    private readonly CollegeStudentService _students;
    private readonly CollegeInstructorService _instructors;
    private readonly CollegeDepartmentService _departments;
    private readonly CollegeCourseService _courses;

    public CollegeController(CollegeDashboardService dashboard, CollegeStudentService students,
        CollegeInstructorService instructors, CollegeDepartmentService departments, CollegeCourseService courses)
    {
        _dashboard = dashboard;
        _students = students;
        _instructors = instructors;
        _departments = departments;
        _courses = courses;
    }

    // ---------- Dashboard ----------

    [HttpGet("dashboard")]
    public async Task<ActionResult<CollegeDashboardDto>> Dashboard() => Ok(await _dashboard.GetAsync());

    // ---------- Lookups ----------

    [HttpGet("lookups/instructors")]
    public async Task<ActionResult<List<InstructorLookupDto>>> LookupInstructors() => Ok(await _dashboard.InstructorsAsync());

    [HttpGet("lookups/teaching-assistants")]
    public async Task<ActionResult<List<TeachingAssistantLookupDto>>> LookupTeachingAssistants() => Ok(await _dashboard.TeachingAssistantsAsync());

    [HttpGet("lookups/offerings")]
    public async Task<ActionResult<List<OfferingLookupDto>>> LookupOfferings() => Ok(await _dashboard.OfferingsAsync());

    [HttpGet("lookups/courses")]
    public async Task<ActionResult<List<CourseLookupDto>>> LookupCourses() => Ok(await _dashboard.CoursesAsync());

    // ---------- Students ----------

    [HttpGet("students")]
    public async Task<ActionResult<PagedResult<StudentListItemDto>>> Students([FromQuery] string? search,
        [FromQuery] AcademicLevel? level, [FromQuery] int? departmentID, [FromQuery] bool? general,
        [FromQuery] EntityStatus? status, [FromQuery] int? page, [FromQuery] int? pageSize)
        => Ok(await _students.ListAsync(search, level, departmentID, general, status, page, pageSize));

    // college.manageStudents (and college.assignAdvisors when an advisor is sent) are checked inside.
    [HttpPost("students")]
    public async Task<ActionResult<StudentCreatedDto>> CreateStudent([FromBody] StudentCreateRequest body)
        => StatusCode(StatusCodes.Status201Created, await _students.CreateAsync(body));

    [HttpGet("students/{studentID:int}")]
    public async Task<ActionResult<StudentRecordDto>> Student(int studentID) => Ok(await _students.GetAsync(studentID));

    // college.assignAdvisors and college.manageStudents are checked inside (they depend on what changed).
    [HttpPut("students/{studentID:int}")]
    public async Task<ActionResult<StudentRecordDto>> UpdateStudent(int studentID, [FromBody] StudentUpdateRequest body)
        => Ok(await _students.UpdateAsync(studentID, body));

    [HttpPost("students/{studentID:int}/activate")]
    [RequirePermission(ManageStudents)]
    public async Task<IActionResult> ActivateStudent(int studentID)
    {
        await _students.SetStatusAsync(studentID, EntityStatus.Active);
        return NoContent();
    }

    [HttpPost("students/{studentID:int}/deactivate")]
    [RequirePermission(ManageStudents)]
    public async Task<IActionResult> DeactivateStudent(int studentID)
    {
        await _students.SetStatusAsync(studentID, EntityStatus.Inactive);
        return NoContent();
    }

    // ---------- Instructors ----------

    [HttpGet("instructors")]
    public async Task<ActionResult<PagedResult<InstructorListItemDto>>> Instructors([FromQuery] string? search,
        [FromQuery] int? departmentID, [FromQuery] EntityStatus? status, [FromQuery] int? page, [FromQuery] int? pageSize)
        => Ok(await _instructors.ListAsync(search, departmentID, status, page, pageSize));

    [HttpPost("instructors")]
    [RequirePermission(ManageInstructors)]
    public async Task<ActionResult<InstructorCreatedDto>> CreateInstructor([FromBody] InstructorCreateRequest body)
        => StatusCode(StatusCodes.Status201Created, await _instructors.CreateAsync(body));

    [HttpGet("instructors/{staffID:int}")]
    public async Task<ActionResult<InstructorRecordDto>> Instructor(int staffID) => Ok(await _instructors.GetAsync(staffID));

    [HttpPut("instructors/{staffID:int}")]
    [RequirePermission(ManageInstructors)]
    public async Task<ActionResult<InstructorRecordDto>> UpdateInstructor(int staffID, [FromBody] InstructorUpdateRequest body)
        => Ok(await _instructors.UpdateAsync(staffID, body));

    [HttpPost("instructors/{staffID:int}/activate")]
    [RequirePermission(ManageInstructors)]
    public async Task<IActionResult> ActivateInstructor(int staffID)
    {
        await _instructors.SetStatusAsync(staffID, EntityStatus.Active);
        return NoContent();
    }

    [HttpPost("instructors/{staffID:int}/deactivate")]
    [RequirePermission(ManageInstructors)]
    public async Task<IActionResult> DeactivateInstructor(int staffID)
    {
        await _instructors.SetStatusAsync(staffID, EntityStatus.Inactive);
        return NoContent();
    }

    // ---------- Departments ----------

    [HttpGet("departments")]
    public async Task<ActionResult<PagedResult<DepartmentListItemDto>>> Departments([FromQuery] string? search,
        [FromQuery] int? page, [FromQuery] int? pageSize)
        => Ok(await _departments.ListAsync(search, page, pageSize));

    [HttpGet("departments/{departmentID:int}")]
    public async Task<ActionResult<DepartmentRecordDto>> Department(int departmentID) => Ok(await _departments.GetAsync(departmentID));

    [HttpPost("departments")]
    [RequirePermission(ManageDepartments)]
    public async Task<ActionResult<DepartmentRecordDto>> CreateDepartment([FromBody] DepartmentCreateRequest body)
        => StatusCode(StatusCodes.Status201Created, await _departments.CreateAsync(body));

    [HttpPut("departments/{departmentID:int}")]
    [RequirePermission(ManageDepartments)]
    public async Task<ActionResult<DepartmentRecordDto>> UpdateDepartment(int departmentID, [FromBody] DepartmentUpdateRequest body)
        => Ok(await _departments.UpdateAsync(departmentID, body));

    [HttpPost("departments/{departmentID:int}/activate")]
    [RequirePermission(ManageDepartments)]
    public async Task<IActionResult> ActivateDepartment(int departmentID)
    {
        await _departments.SetStatusAsync(departmentID, EntityStatus.Active);
        return NoContent();
    }

    [HttpPost("departments/{departmentID:int}/deactivate")]
    [RequirePermission(ManageDepartments)]
    public async Task<IActionResult> DeactivateDepartment(int departmentID)
    {
        await _departments.SetStatusAsync(departmentID, EntityStatus.Inactive);
        return NoContent();
    }

    [HttpGet("departments/{departmentID:int}/courses")]
    public async Task<ActionResult<PagedResult<CourseListItemDto>>> DepartmentCourses(int departmentID,
        [FromQuery] string? search, [FromQuery] AcademicLevel? level, [FromQuery] int? page, [FromQuery] int? pageSize)
        => Ok(await _courses.ListAsync(departmentID, false, search, level, page, pageSize));

    // ---------- Courses ----------

    [HttpGet("courses/summary")]
    public async Task<ActionResult<CourseSummaryDto>> CourseSummary() => Ok(await _courses.SummaryAsync());

    [HttpGet("courses")]
    public async Task<ActionResult<PagedResult<CourseListItemDto>>> Courses([FromQuery] bool? general,
        [FromQuery] string? search, [FromQuery] AcademicLevel? level, [FromQuery] int? page, [FromQuery] int? pageSize)
        => Ok(await _courses.ListAsync(null, general == true, search, level, page, pageSize));

    [HttpGet("courses/{courseID:int}")]
    public async Task<ActionResult<CourseRecordDto>> Course(int courseID) => Ok(await _courses.GetAsync(courseID));

    [HttpPost("courses")]
    [RequirePermission(ManageCourses)]
    public async Task<ActionResult<CourseRecordDto>> CreateCourse([FromBody] CourseSaveRequest body)
        => StatusCode(StatusCodes.Status201Created, await _courses.CreateAsync(body));

    [HttpPut("courses/{courseID:int}")]
    [RequirePermission(ManageCourses)]
    public async Task<ActionResult<CourseRecordDto>> UpdateCourse(int courseID, [FromBody] CourseSaveRequest body)
        => Ok(await _courses.UpdateAsync(courseID, body));

    [HttpPost("courses/{courseID:int}/activate")]
    [RequirePermission(ManageCourses)]
    public async Task<IActionResult> ActivateCourse(int courseID)
    {
        await _courses.SetStatusAsync(courseID, EntityStatus.Active);
        return NoContent();
    }

    [HttpPost("courses/{courseID:int}/deactivate")]
    [RequirePermission(ManageCourses)]
    public async Task<IActionResult> DeactivateCourse(int courseID)
    {
        await _courses.SetStatusAsync(courseID, EntityStatus.Inactive);
        return NoContent();
    }
}
