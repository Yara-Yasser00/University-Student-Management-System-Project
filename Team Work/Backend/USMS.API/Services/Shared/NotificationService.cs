using Microsoft.EntityFrameworkCore;
using USMS.API.Dtos.Shared;
using USMS.API.Infrastructure;
using USMS.Data;

namespace USMS.API.Services.Shared;

// The bell list of the signed-in user (section 2, 9b points 2 and 3).
public class NotificationService
{
    private readonly UsmsDbContext _db;
    private readonly ICurrentUser _user;

    public NotificationService(UsmsDbContext db, ICurrentUser user)
    {
        _db = db;
        _user = user;
    }

    public async Task<List<NotificationDto>> GetMineAsync()
    {
        var loginId = _user.LoginID;
        var items = await _db.Notifications.AsNoTracking()
            .Where(n => n.LoginID == loginId)
            .OrderByDescending(n => n.CreatedAt)
            .ThenByDescending(n => n.NotificationID)
            .Select(n => new NotificationDto
            {
                NotificationID = n.NotificationID,
                Title = n.Title,
                Body = n.Body,
                IsRead = n.IsRead,
                CreatedAt = n.CreatedAt
            })
            .ToListAsync();
        foreach (var item in items) item.Type = NotificationSender.TypeOf(item.Title);
        return items;
    }

    // 404 not_found when the notification does not exist or belongs to another user.
    public async Task MarkReadAsync(int notificationId)
    {
        var loginId = _user.LoginID;
        var notification = await _db.Notifications
            .FirstOrDefaultAsync(n => n.NotificationID == notificationId && n.LoginID == loginId)
            ?? throw ApiException.NotFound("Notification not found.");

        if (!notification.IsRead)
        {
            notification.IsRead = true;
            await _db.SaveChangesAsync();
        }
    }

    public async Task MarkAllReadAsync()
    {
        var loginId = _user.LoginID;
        await _db.Notifications
            .Where(n => n.LoginID == loginId && !n.IsRead)
            .ExecuteUpdateAsync(s => s.SetProperty(n => n.IsRead, true));
    }
}
