using System.Security.Claims;
using System.Text;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
using USMS.API.Infrastructure;
using USMS.Data.Enums;

namespace USMS.API.Services.Shared;

// Creates the JWT: valid 8 hours, no refresh token. Claims: personID, loginID, role, collegeCode.
public class TokenService
{
    private readonly JwtOptions _options;

    public TokenService(IOptions<JwtOptions> options) => _options = options.Value;

    public (string Token, DateTime ExpiresAt) Create(int personId, string loginId, UserRole role, string? collegeCode)
    {
        var expiresAt = DateTime.UtcNow.AddHours(_options.LifetimeHours);
        expiresAt = expiresAt.AddTicks(-(expiresAt.Ticks % TimeSpan.TicksPerSecond)); // whole seconds

        var claims = new List<Claim>
        {
            new(ClaimNames.PersonId, personId.ToString()),
            new(ClaimNames.LoginId, loginId),
            new(ClaimNames.Role, role.ToString()),
        };
        if (collegeCode is not null)
            claims.Add(new Claim(ClaimNames.CollegeCode, collegeCode));

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_options.Key));
        var descriptor = new SecurityTokenDescriptor
        {
            Issuer = _options.Issuer,
            Audience = _options.Audience,
            Subject = new ClaimsIdentity(claims),
            Expires = expiresAt,
            IssuedAt = DateTime.UtcNow,
            NotBefore = DateTime.UtcNow,
            SigningCredentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256)
        };

        return (new JsonWebTokenHandler().CreateToken(descriptor), expiresAt);
    }
}
