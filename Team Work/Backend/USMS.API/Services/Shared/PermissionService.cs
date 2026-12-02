using Microsoft.EntityFrameworkCore;
using USMS.API.Dtos.Shared;
using USMS.API.Infrastructure;
using USMS.Data;
using USMS.Data.Entities;
using USMS.Data.Enums;

namespace USMS.API.Services.Shared;

// Permission rule (rules 14): a permission is on when IsEnabled or IsLocked.
// A child permission is off when its parent is off (PermissionParents).
public class PermissionService
{
    private readonly UsmsDbContext _db;
    private readonly ICurrentUser _user;

    public PermissionService(UsmsDbContext db, ICurrentUser user)
    {
        _db = db;
        _user = user;
    }

    private static bool OwnOn(Permission p) => p.IsEnabled || p.IsLocked;

    // Effective state of every permission in the dictionary (own state and parent state).
    private static bool EffectiveOn(string key, IReadOnlyDictionary<string, Permission> all)
    {
        if (!all.TryGetValue(key, out var permission) || !OwnOn(permission)) return false;
        var parent = PermissionParents.Requires(key);
        return parent is null || EffectiveOn(parent, all);
    }

    public async Task<bool> IsOnAsync(string permissionKey)
    {
        var keys = new List<string> { permissionKey };
        for (var parent = PermissionParents.Requires(permissionKey); parent is not null; parent = PermissionParents.Requires(parent))
            keys.Add(parent);

        var rows = await _db.Permissions.AsNoTracking()
            .Where(p => keys.Contains(p.PermissionKey))
            .ToDictionaryAsync(p => p.PermissionKey);

        return EffectiveOn(permissionKey, rows);
    }

    // Throws 403 permission_disabled when the permission is off.
    public async Task EnsureOnAsync(string permissionKey)
    {
        if (!await IsOnAsync(permissionKey))
            throw ApiException.PermissionDisabled();
    }

    // GET /api/me/permissions: the permissions of the user's role with their effective state.
    // University Admin: empty list (9b point 4).
    public async Task<List<MyPermissionDto>> GetMineAsync()
    {
        var role = _user.Role;
        if (role == UserRole.UniversityAdmin) return new List<MyPermissionDto>();

        var all = await _db.Permissions.AsNoTracking().ToDictionaryAsync(p => p.PermissionKey);

        return all.Values
            .Where(p => p.Role == role)
            .OrderBy(p => p.PermissionKey)
            .Select(p => new MyPermissionDto
            {
                PermissionKey = p.PermissionKey,
                IsEnabled = EffectiveOn(p.PermissionKey, all)
            })
            .ToList();
    }
}
