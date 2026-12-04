using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using USMS.API.Services.Shared;
using USMS.Data;
using USMS.Data.Enums;

namespace USMS.API.Infrastructure;

// Runs after JWT authentication on every signed-in request. A token stays valid for its
// whole lifetime, so the account, the College Admin assignment and the college are read
// again here: if any of them was deactivated, the request answers 403 account_inactive
// with the same message as sign-in. The University Admin has no college: only the account
// status applies. Endpoints that allow anonymous access (sign-in) are not checked.
public class AccountStatusMiddleware
{
    private readonly RequestDelegate _next;

    public AccountStatusMiddleware(RequestDelegate next) => _next = next;

    public async Task InvokeAsync(HttpContext context, UsmsDbContext db)
    {
        var endpoint = context.GetEndpoint();
        var personClaim = context.User.FindFirst(ClaimNames.PersonId)?.Value;
        if (context.User.Identity?.IsAuthenticated != true
            || endpoint?.Metadata.GetMetadata<IAllowAnonymous>() is not null
            || !int.TryParse(personClaim, out var personId))
        {
            await _next(context);
            return;
        }

        // One query: account status, College Admin flag and the status of the user's college.
        var state = await db.UserAccounts.AsNoTracking()
            .Where(a => a.PersonID == personId)
            .Select(a => new
            {
                a.Status,
                a.Role,
                AdminActive = db.CollegeAdmins.Where(x => x.PersonID == a.PersonID)
                    .Select(x => (bool?)x.IsActive).FirstOrDefault(),
                CollegeStatus = db.Colleges
                    .Where(c => c.CollegeCode == (
                        a.Role == UserRole.Student
                            ? db.Students.Where(s => s.PersonID == a.PersonID).Select(s => s.CollegeCode).FirstOrDefault()
                            : a.Role == UserRole.Instructor
                                ? db.StaffMembers.Where(s => s.PersonID == a.PersonID).Select(s => s.Department.CollegeCode).FirstOrDefault()
                                : db.CollegeAdmins.Where(x => x.PersonID == a.PersonID).Select(x => x.CollegeCode).FirstOrDefault()))
                    .Select(c => (EntityStatus?)c.Status)
                    .FirstOrDefault()
            })
            .FirstOrDefaultAsync();

        var active = state is not null
            && state.Status == EntityStatus.Active
            && (state.Role == UserRole.UniversityAdmin
                || ((state.Role != UserRole.CollegeAdmin || state.AdminActive == true)
                    && state.CollegeStatus == EntityStatus.Active));

        if (!active)
            throw new ApiException(StatusCodes.Status403Forbidden, ErrorCodes.AccountInactive,
                AuthService.AccountInactiveMessage);

        await _next(context);
    }
}
