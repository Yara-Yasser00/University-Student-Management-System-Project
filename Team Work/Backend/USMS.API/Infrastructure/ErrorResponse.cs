using System.Text.Json;
using System.Text.Json.Serialization;

namespace USMS.API.Infrastructure;

// The one error shape of the API: { code, message, fieldErrors? } plus optional extra fields.
public class ErrorResponse
{
    public string Code { get; set; } = null!;
    public string Message { get; set; } = null!;

    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public IDictionary<string, string>? FieldErrors { get; set; }

    [JsonExtensionData]
    public IDictionary<string, object?>? Extra { get; set; }

    public static ErrorResponse From(ApiException ex) => new()
    {
        Code = ex.Code,
        Message = ex.Message,
        FieldErrors = ex.FieldErrors,
        Extra = ex.Extra
    };

    public static async Task WriteAsync(HttpContext context, int statusCode, ErrorResponse error)
    {
        if (context.Response.HasStarted) return;

        var options = context.RequestServices
            .GetRequiredService<Microsoft.Extensions.Options.IOptions<Microsoft.AspNetCore.Http.Json.JsonOptions>>()
            .Value.SerializerOptions;

        context.Response.StatusCode = statusCode;
        context.Response.ContentType = "application/json; charset=utf-8";
        await context.Response.WriteAsync(JsonSerializer.Serialize(error, options));
    }
}
