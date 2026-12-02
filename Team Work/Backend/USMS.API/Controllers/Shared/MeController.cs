using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using USMS.API.Dtos.Shared;
using USMS.API.Infrastructure;
using USMS.API.Services.Shared;

namespace USMS.API.Controllers.Shared;

// Endpoints about the signed-in user (all four roles).
[ApiController]
[Route("api/me")]
[Authorize]
public class MeController : ControllerBase
{
    private readonly PermissionService _permissions;
    private readonly ProfileService _profiles;

    public MeController(PermissionService permissions, ProfileService profiles)
    {
        _permissions = permissions;
        _profiles = profiles;
    }

    // GET /api/me/permissions → [{ permissionKey, isEnabled }] (empty for the University Admin).
    [HttpGet("permissions")]
    public async Task<ActionResult<List<MyPermissionDto>>> Permissions()
        => Ok(await _permissions.GetMineAsync());

    // GET /api/me/profile: one shape per role (9c, 9i, 9o, 9t).
    [HttpGet("profile")]
    [ProducesResponseType<StudentProfileDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<InstructorProfileDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<CollegeAdminProfileDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<UniversityAdminProfileDto>(StatusCodes.Status200OK)]
    public async Task<ActionResult<object>> Profile()
        => Ok((object)await _profiles.GetAsync());

    // PUT /api/me/contact → 204.
    [HttpPut("contact")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ErrorResponse>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ErrorResponse>(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Contact([FromBody] ContactUpdateRequest body)
    {
        await _profiles.UpdateContactAsync(body);
        return NoContent();
    }
}
