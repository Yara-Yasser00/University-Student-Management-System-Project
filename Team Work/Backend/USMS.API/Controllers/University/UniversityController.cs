using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using USMS.API.Dtos.Universities;
using USMS.API.Infrastructure;
using USMS.API.Services.Universities;
using USMS.Data.Enums;

// Namespace "Universities" (plural), the same pattern as the other role folders.
namespace USMS.API.Controllers.Universities;

// University Admin endpoints (section 6, 9t, 9u, 9w). Wrong role → 403 forbidden.
[ApiController]
[Route("api/university")]
[Authorize(Roles = Roles.UniversityAdmin)]
public class UniversityController : ControllerBase
{
    private readonly UniversityCollegeService _colleges;
    private readonly UniversityAdminService _admins;
    private readonly UniversityStatisticsService _statistics;
    private readonly UniversityPermissionService _permissions;

    public UniversityController(UniversityCollegeService colleges, UniversityAdminService admins,
        UniversityStatisticsService statistics, UniversityPermissionService permissions)
    {
        _colleges = colleges;
        _admins = admins;
        _statistics = statistics;
        _permissions = permissions;
    }

    // ---------- Dashboard ----------

    [HttpGet("dashboard")]
    public async Task<ActionResult<UniversityDashboardDto>> Dashboard() => Ok(await _colleges.DashboardAsync());

    // ---------- Colleges ----------

    [HttpGet("colleges")]
    public async Task<ActionResult<PagedResult<CollegeListItemDto>>> Colleges([FromQuery] string? search,
        [FromQuery] int? page, [FromQuery] int? pageSize)
        => Ok(await _colleges.ListAsync(search, page, pageSize));

    [HttpPost("colleges")]
    public async Task<ActionResult<CollegeRecordDto>> CreateCollege([FromBody] CollegeCreateRequest body)
        => StatusCode(StatusCodes.Status201Created, await _colleges.CreateAsync(body));

    [HttpGet("colleges/{collegeCode}")]
    public async Task<ActionResult<CollegeRecordDto>> College(string collegeCode) => Ok(await _colleges.GetAsync(collegeCode));

    [HttpPut("colleges/{collegeCode}")]
    public async Task<ActionResult<CollegeRecordDto>> UpdateCollege(string collegeCode, [FromBody] CollegeUpdateRequest body)
        => Ok(await _colleges.UpdateAsync(collegeCode, body));

    [HttpGet("colleges/{collegeCode}/instructors")]
    public async Task<ActionResult<List<CollegeInstructorDto>>> CollegeInstructors(string collegeCode)
        => Ok(await _colleges.InstructorsAsync(collegeCode));

    [HttpPost("colleges/{collegeCode}/deactivate")]
    public async Task<IActionResult> DeactivateCollege(string collegeCode)
    {
        await _colleges.SetStatusAsync(collegeCode, EntityStatus.Inactive);
        return NoContent();
    }

    [HttpPost("colleges/{collegeCode}/activate")]
    public async Task<IActionResult> ActivateCollege(string collegeCode)
    {
        await _colleges.SetStatusAsync(collegeCode, EntityStatus.Active);
        return NoContent();
    }

    // ---------- College Admins ----------

    [HttpGet("college-admins")]
    public async Task<ActionResult<PagedResult<CollegeAdminListItemDto>>> CollegeAdmins([FromQuery] string? search,
        [FromQuery] string? collegeCode, [FromQuery] EntityStatus? status, [FromQuery] int? page, [FromQuery] int? pageSize)
        => Ok(await _admins.ListAsync(search, collegeCode, status, page, pageSize));

    [HttpPost("college-admins")]
    public async Task<ActionResult<CollegeAdminCreatedDto>> CreateCollegeAdmin([FromBody] CollegeAdminCreateRequest body)
        => StatusCode(StatusCodes.Status201Created, await _admins.CreateAsync(body));

    [HttpGet("college-admins/{adminID:int}")]
    public async Task<ActionResult<CollegeAdminRecordDto>> CollegeAdmin(int adminID) => Ok(await _admins.GetAsync(adminID));

    [HttpPut("college-admins/{adminID:int}")]
    public async Task<ActionResult<CollegeAdminRecordDto>> UpdateCollegeAdmin(int adminID, [FromBody] CollegeAdminUpdateRequest body)
        => Ok(await _admins.UpdateAsync(adminID, body));

    [HttpPost("college-admins/{adminID:int}/deactivate")]
    public async Task<IActionResult> DeactivateCollegeAdmin(int adminID)
    {
        await _admins.SetActiveAsync(adminID, false);
        return NoContent();
    }

    [HttpPost("college-admins/{adminID:int}/activate")]
    public async Task<IActionResult> ActivateCollegeAdmin(int adminID)
    {
        await _admins.SetActiveAsync(adminID, true);
        return NoContent();
    }

    // ---------- Statistics ----------

    [HttpGet("statistics")]
    public async Task<ActionResult<UniversityStatisticsDto>> Statistics([FromQuery] int? termID) => Ok(await _statistics.GetAsync(termID));

    // ---------- Permissions ----------

    [HttpGet("permissions")]
    public async Task<ActionResult<PermissionsPageDto>> Permissions() => Ok(await _permissions.GetAsync());

    [HttpPut("permissions")]
    public async Task<ActionResult<PermissionsPageDto>> UpdatePermissions([FromBody] PermissionsUpdateRequest body)
        => Ok(await _permissions.UpdateAsync(body));

    [HttpGet("permissions/change-log")]
    public async Task<ActionResult<PagedResult<ChangeLogItemDto>>> ChangeLog([FromQuery] int? page, [FromQuery] int? pageSize)
        => Ok(await _permissions.ChangeLogAsync(page, pageSize));
}
