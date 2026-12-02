namespace USMS.API.Infrastructure;

// Turns every exception into the unified error shape.
public class ErrorHandlingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ErrorHandlingMiddleware> _logger;

    public ErrorHandlingMiddleware(RequestDelegate next, ILogger<ErrorHandlingMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (ApiException ex)
        {
            await ErrorResponse.WriteAsync(context, ex.StatusCode, ErrorResponse.From(ex));
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unhandled error on {Method} {Path}", context.Request.Method, context.Request.Path);
            await ErrorResponse.WriteAsync(context, StatusCodes.Status500InternalServerError, new ErrorResponse
            {
                Code = ErrorCodes.ServerError,
                Message = "An unexpected error occurred."
            });
        }
    }
}
