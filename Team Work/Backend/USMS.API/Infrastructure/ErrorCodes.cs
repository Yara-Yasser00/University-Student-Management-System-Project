namespace USMS.API.Infrastructure;

// Error codes sent in the "code" field (API Requirements, sections 1, 9b, 9k, 9n, 9w).
public static class ErrorCodes
{
    public const string ValidationError = "validation_error";       // 400
    public const string InvalidLoginId = "invalid_login_id";       // 400
    public const string LoginIdRequired = "login_id_required";     // 400
    public const string PasswordRequired = "password_required";    // 400
    public const string Unauthorized = "unauthorized";             // 401
    public const string InvalidCredentials = "invalid_credentials"; // 401
    public const string Forbidden = "forbidden";                   // 403
    public const string PermissionDisabled = "permission_disabled"; // 403
    public const string AccountInactive = "account_inactive";      // 403
    public const string NotFound = "not_found";                    // 404
    public const string Conflict = "conflict";                     // 409
    public const string ServerError = "server_error";              // 500 (not in the API files; unexpected errors only)
}
