using Microsoft.EntityFrameworkCore;
using USMS.API.Dtos.Universities;
using USMS.API.Infrastructure;
using USMS.API.Services.Shared;
using USMS.Data;
using USMS.Data.Entities;

namespace USMS.API.Services.Universities;

// Permission catalogue (9u, section 6, rules 14 "Permission parents", Q37).
// isEnabled is always true for a locked permission. A child cannot be switched on while its parent
// is off; switching a parent off switches its children off too, and every real change writes one
// PermissionChangeLog row. No reset endpoint (Q37).
public class UniversityPermissionService
{
    private const int DefaultLogPageSize = 30;

    private readonly UsmsDbContext _db;
    private readonly ICurrentUser _user;

    public UniversityPermissionService(UsmsDbContext db, ICurrentUser user)
    {
        _db = db;
        _user = user;
    }

    private static bool OwnOn(Permission p) => p.IsEnabled || p.IsLocked;

    // ---------- GET /api/university/permissions ----------

    public async Task<PermissionsPageDto> GetAsync()
    {
        var rows = (await _db.Permissions.AsNoTracking().ToListAsync())
            .OrderBy(p => PermissionCatalogue.IndexOf(p.PermissionKey)).ThenBy(p => p.PermissionKey)
            .ToList();

        return new PermissionsPageDto
        {
            Permissions = rows.Select(p => new PermissionRowDto
            {
                PermissionKey = p.PermissionKey, Role = p.Role, GroupName = p.GroupName, Label = p.Label,
                Description = p.Description, DefaultOn = p.DefaultOn, IsLocked = p.IsLocked,
                IsEnabled = OwnOn(p), Requires = PermissionParents.Requires(p.PermissionKey)
            }).ToList(),
            Summary = rows.GroupBy(p => p.Role)
                .OrderBy(g => g.Key)
                .Select(g => new RoleSummaryDto { Role = g.Key, Enabled = g.Count(OwnOn), Total = g.Count() })
                .ToList()
        };
    }

    // ---------- PUT /api/university/permissions ----------
    // body { changes: [ { permissionKey, isEnabled } ] }; errors under fieldErrors.changes.

    public async Task<PermissionsPageDto> UpdateAsync(PermissionsUpdateRequest body)
    {
        var changes = body.Changes ?? new List<PermissionChangeRequest>();
        var all = await _db.Permissions.ToDictionaryAsync(p => p.PermissionKey);
        var errors = new List<string>();

        if (changes.Count == 0) errors.Add("Change at least one permission.");
        if (changes.Any(c => c.PermissionKey is null || c.IsEnabled is null))
            errors.Add("Every change needs permissionKey and isEnabled.");
        foreach (var key in changes.Where(c => c.PermissionKey is not null).GroupBy(c => c.PermissionKey!).Where(g => g.Count() > 1).Select(g => g.Key))
            errors.Add($"{key} appears more than once.");
        foreach (var c in changes.Where(c => c.PermissionKey is not null && !all.ContainsKey(c.PermissionKey)))
            errors.Add($"Unknown permission {c.PermissionKey}.");
        if (errors.Count > 0) throw Invalid(errors);

        // Final state: stored state with the changes applied (locked permissions stay on).
        var final = all.Values.ToDictionary(p => p.PermissionKey, OwnOn);
        foreach (var c in changes)
        {
            var p = all[c.PermissionKey!];
            if (p.IsLocked && c.IsEnabled == false)
                errors.Add($"{p.Label} is locked and cannot be switched off.");
            final[p.PermissionKey] = c.IsEnabled!.Value || p.IsLocked;
        }

        // A child switched on while its parent ends up off is an error.
        foreach (var c in changes.Where(c => c.IsEnabled == true))
        {
            var parent = PermissionParents.Requires(c.PermissionKey!);
            if (parent is not null && !final[parent])
                errors.Add($"{all[c.PermissionKey!].Label} needs {all[parent].Label} to be on.");
        }
        if (errors.Count > 0) throw Invalid(errors);

        // A parent that ends up off switches its children off.
        foreach (var (child, parent) in PermissionParents.ParentOf)
            if (!final[parent] && final[child] && !all[child].IsLocked)
                final[child] = false;

        var now = DateTime.UtcNow;
        var adminId = _user.PersonID;
        foreach (var p in all.Values.Where(p => !p.IsLocked && p.IsEnabled != final[p.PermissionKey]))
        {
            _db.PermissionChangeLogs.Add(new PermissionChangeLog
            {
                PermissionKey = p.PermissionKey, ChangedByAdminID = adminId,
                OldIsEnabled = p.IsEnabled, NewIsEnabled = final[p.PermissionKey], ChangedAt = now
            });
            p.IsEnabled = final[p.PermissionKey];
            p.UpdatedByAdminID = adminId;
            p.UpdatedAt = now;
        }
        await _db.SaveChangesAsync();

        return await GetAsync();
    }

    private static ApiException Invalid(List<string> errors)
        => ApiException.Validation(new Dictionary<string, string> { ["changes"] = string.Join(" ", errors.Distinct()) });

    // ---------- GET /api/university/permissions/change-log?page=&pageSize= ----------
    // Newest first; default page size 30.

    public async Task<PagedResult<ChangeLogItemDto>> ChangeLogAsync(int? page, int? pageSize)
    {
        var (p, size) = Paging.Normalize(page, pageSize ?? DefaultLogPageSize);
        var query = _db.PermissionChangeLogs.AsNoTracking();
        var total = await query.CountAsync();
        var items = await query
            .OrderByDescending(c => c.ChangedAt).ThenByDescending(c => c.ChangeID)
            .Skip((p - 1) * size).Take(size)
            .Select(c => new ChangeLogItemDto
            {
                ChangeID = c.ChangeID, ChangedAt = c.ChangedAt, ChangedByName = c.ChangedByAdmin.NameEn,
                Role = c.Permission.Role, PermissionKey = c.PermissionKey, PermissionLabel = c.Permission.Label,
                NewIsEnabled = c.NewIsEnabled
            })
            .ToListAsync();
        return new PagedResult<ChangeLogItemDto> { Items = items, Page = p, PageSize = size, TotalCount = total };
    }
}
