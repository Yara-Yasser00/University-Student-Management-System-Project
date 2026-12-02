using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using USMS.API.Dtos.Shared;
using USMS.API.Infrastructure;
using USMS.API.Services.Shared;

namespace USMS.API.Controllers.Shared;

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly AuthService _auth;
    private readonly ICurrentUser _user;

    public AuthController(AuthService auth, ICurrentUser user)
    {
        _auth = auth;
        _user = user;
    }

    // POST /api/auth/login
    [HttpPost("login")]
    [AllowAnonymous]
    [ProducesResponseType<LoginResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ErrorResponse>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ErrorResponse>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ErrorResponse>(StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<LoginResponse>> Login([FromBody] LoginRequest request)
        => Ok(await _auth.LoginAsync(request));

    // GET /api/auth/me
    [HttpGet("me")]
    [Authorize]
    [ProducesResponseType<AuthUserDto>(StatusCodes.Status200OK)]
    public async Task<ActionResult<AuthUserDto>> Me()
        => Ok(await _auth.GetMeAsync(_user.LoginID));
}
