using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using USMS.API.Dtos.Shared;
using USMS.API.Services.Shared;

namespace USMS.API.Controllers.Shared;

// Shared lookups for selects and filters (section 7), open to every signed-in role.
[ApiController]
[Authorize]
public class LookupsController : ControllerBase
{
    private readonly LookupService _lookups;

    public LookupsController(LookupService lookups) => _lookups = lookups;

    // GET /api/terms/current
    [HttpGet("api/terms/current")]
    public async Task<ActionResult<CurrentTermDto>> CurrentTerm()
        => Ok(await _lookups.GetCurrentTermAsync());

    // GET /api/lookups/terms?withResults=
    [HttpGet("api/lookups/terms")]
    public async Task<ActionResult<List<TermLookupDto>>> Terms([FromQuery] bool withResults = false)
        => Ok(await _lookups.GetTermsAsync(withResults));

    // GET /api/lookups/colleges
    [HttpGet("api/lookups/colleges")]
    public async Task<ActionResult<List<CollegeLookupDto>>> Colleges()
        => Ok(await _lookups.GetCollegesAsync());

    // GET /api/lookups/departments?collegeCode=
    [HttpGet("api/lookups/departments")]
    public async Task<ActionResult<List<DepartmentLookupDto>>> Departments([FromQuery] string? collegeCode)
        => Ok(await _lookups.GetDepartmentsAsync(collegeCode));

    // GET /api/lookups/rooms
    [HttpGet("api/lookups/rooms")]
    public async Task<ActionResult<List<RoomLookupDto>>> Rooms()
        => Ok(await _lookups.GetRoomsAsync());

    // GET /api/lookups/grade-scale
    [HttpGet("api/lookups/grade-scale")]
    public async Task<ActionResult<List<GradeScaleDto>>> GradeScale()
        => Ok(await _lookups.GetGradeScaleAsync());
}
