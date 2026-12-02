using USMS.Data.Enums;

namespace USMS.API.Dtos.Shared;

// POST /api/auth/login body. Fields are nullable so the API answers its own error codes
// (login_id_required, password_required) instead of a generic model error.
public class LoginRequest
{
    public string? LoginID { get; set; }
    public string? Password { get; set; }
    public string? Portal { get; set; } // student / instructor / admin
}

public class LoginResponse
{
    public string Token { get; set; } = null!;
    public DateTime ExpiresAt { get; set; }
    public AuthUserDto User { get; set; } = null!;
}

// "user" of the login response and the body of GET /api/auth/me (section 2, 9b point 1).
public class AuthUserDto
{
    public string LoginID { get; set; } = null!;
    public UserRole Role { get; set; }
    public int PersonID { get; set; }
    public string NameEn { get; set; } = null!;
    public string Email { get; set; } = null!;
    public string? CollegeCode { get; set; } // null for University Admin only
}

public class MyPermissionDto
{
    public string PermissionKey { get; set; } = null!;
    public bool IsEnabled { get; set; }
}
