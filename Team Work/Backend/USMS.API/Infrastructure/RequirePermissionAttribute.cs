using Microsoft.AspNetCore.Mvc.Filters;
using USMS.API.Services.Shared;

namespace USMS.API.Infrastructure;

// Put on a write action: [RequirePermission("student.registerCourses")].
// When the permission is off (own state or parent), the call answers 403 permission_disabled.
// Runs after authentication and role checks, so a wrong role still answers 403 forbidden.
[AttributeUsage(AttributeTargets.Method | AttributeTargets.Class, AllowMultiple = true)]
public class RequirePermissionAttribute : Attribute, IAsyncActionFilter
{
    public string PermissionKey { get; }

    public RequirePermissionAttribute(string permissionKey) => PermissionKey = permissionKey;

    public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
    {
        var permissions = context.HttpContext.RequestServices.GetRequiredService<PermissionService>();
        await permissions.EnsureOnAsync(PermissionKey);
        await next();
    }
}
