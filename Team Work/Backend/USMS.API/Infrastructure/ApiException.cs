namespace USMS.API.Infrastructure;

// Thrown by services to answer with the unified error shape { code, message, fieldErrors? }.
// Caught by ErrorHandlingMiddleware. "Extra" carries additional top-level fields
// (for example "conflicts" or "missingCount") for the error codes that need them.
public class ApiException : Exception
{
    public int StatusCode { get; }
    public string Code { get; }
    public IDictionary<string, string>? FieldErrors { get; }
    public IDictionary<string, object?>? Extra { get; }

    public ApiException(int statusCode, string code, string message,
        IDictionary<string, string>? fieldErrors = null,
        IDictionary<string, object?>? extra = null)
        : base(message)
    {
        StatusCode = statusCode;
        Code = code;
        FieldErrors = fieldErrors;
        Extra = extra;
    }

    // Common errors (codes agreed in the API files, section 1 and 9b).
    public static ApiException NotFound(string message = "The requested item was not found.")
        => new(StatusCodes.Status404NotFound, ErrorCodes.NotFound, message);

    public static ApiException Forbidden(string message = "You do not have access to this page.")
        => new(StatusCodes.Status403Forbidden, ErrorCodes.Forbidden, message);

    public static ApiException PermissionDisabled(string message = "This action is turned off by the university administration.")
        => new(StatusCodes.Status403Forbidden, ErrorCodes.PermissionDisabled, message);

    public static ApiException Validation(IDictionary<string, string> fieldErrors,
        string message = "Please correct the highlighted fields.")
        => new(StatusCodes.Status400BadRequest, ErrorCodes.ValidationError, message, fieldErrors);
}
