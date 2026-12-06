using Microsoft.EntityFrameworkCore;
using USMS.Data;
using USMS.Data.Entities;
using USMS.Data.Enums;

namespace USMS.API.Services.Shared;

// Automatic notifications. The rows are only added to the context: the caller's SaveChangesAsync
// (or its transaction) writes them together with the action. IsRead false, CreatedAt now (UTC).
// A recipient with no account or an inactive account is skipped.
public class NotificationSender
{
    // Titles (GET /api/notifications computes "type" from them).
    public const string FormChangesRequested = "Registration form: changes requested";
    public const string FormApproved = "Registration form approved";
    public const string ResultsSubmitted = "Results submitted";
    public const string ResultsReturned = "Results returned";
    public const string ResultsApproved = "Results approved";
    public const string ResultsPublished = "Results published";
    public const string GradeCorrected = "Grade corrected";

    private readonly UsmsDbContext _db;

    public NotificationSender(UsmsDbContext db) => _db = db;

    public async Task AddAsync(IEnumerable<int> personIds, string title, string body)
    {
        var ids = personIds.Distinct().ToList();
        if (ids.Count == 0) return;

        var logins = await _db.UserAccounts.AsNoTracking()
            .Where(a => ids.Contains(a.PersonID) && a.Status == EntityStatus.Active)
            .Select(a => a.LoginID)
            .ToListAsync();
        var now = DateTime.UtcNow;
        foreach (var login in logins)
            _db.Notifications.Add(new Notification { LoginID = login, Title = title, Body = body, IsRead = false, CreatedAt = now });
    }

    public Task AddAsync(int personId, string title, string body) => AddAsync(new[] { personId }, title, body);

    // The active College Admin of the college (CollegeAdmin.IsActive).
    public async Task AddToCollegeAdminAsync(string collegeCode, string title, string body)
    {
        var ids = await _db.CollegeAdmins.AsNoTracking()
            .Where(a => a.CollegeCode == collegeCode && a.IsActive)
            .Select(a => a.PersonID)
            .ToListAsync();
        await AddAsync(ids, title, body);
    }

    // Type of a notification from its title (no column): RegistrationForm, Results, GradeCorrection or General.
    public static string TypeOf(string title) => title switch
    {
        FormChangesRequested or FormApproved => "RegistrationForm",
        ResultsSubmitted or ResultsReturned or ResultsApproved or ResultsPublished => "Results",
        GradeCorrected => "GradeCorrection",
        _ => "General"
    };
}
