using USMS.Data.Enums;

namespace USMS.API.Infrastructure;

// The signed-in user, read from the JWT claims of the current request.
public interface ICurrentUser
{
    bool IsAuthenticated { get; }
    int PersonID { get; }
    string LoginID { get; }
    UserRole Role { get; }

    // College of the user: null for the University Admin only.
    string? CollegeCode { get; }

    // College of a College Admin (always present for that role).
    string RequiredCollegeCode { get; }
}

public class CurrentUser : ICurrentUser
{
    private readonly IHttpContextAccessor _accessor;

    public CurrentUser(IHttpContextAccessor accessor) => _accessor = accessor;

    private System.Security.Claims.ClaimsPrincipal Principal
        => _accessor.HttpContext?.User ?? new System.Security.Claims.ClaimsPrincipal();

    private string Claim(string type)
        => Principal.FindFirst(type)?.Value
           ?? throw new ApiException(StatusCodes.Status401Unauthorized, ErrorCodes.Unauthorized, "Please sign in.");

    public bool IsAuthenticated => Principal.Identity?.IsAuthenticated == true;

    public int PersonID => int.Parse(Claim(ClaimNames.PersonId));

    public string LoginID => Claim(ClaimNames.LoginId);

    public UserRole Role => Enum.Parse<UserRole>(Claim(ClaimNames.Role));

    public string? CollegeCode
    {
        get
        {
            var value = Principal.FindFirst(ClaimNames.CollegeCode)?.Value;
            return string.IsNullOrEmpty(value) ? null : value;
        }
    }

    public string RequiredCollegeCode => CollegeCode ?? throw ApiException.Forbidden();
}
