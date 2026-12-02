namespace USMS.API.Infrastructure;

// Bound from the "Jwt" section of appsettings.
public class JwtOptions
{
    public string Issuer { get; set; } = "USMS.API";
    public string Audience { get; set; } = "USMS.Frontend";
    public string Key { get; set; } = "";
    public int LifetimeHours { get; set; } = 8; // 8 hours, no refresh token (rules 14)
}
