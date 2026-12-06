using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using USMS.API.Services.Shared;
using USMS.API.Dtos.Universities;
using USMS.API.Infrastructure;
using USMS.Data;
using USMS.Data.Entities;
using USMS.Data.Enums;

namespace USMS.API.Services.Universities;

// College Admins (9u, Q33, Q35). One active admin per college.
// status is Active only when CollegeAdmin.IsActive and UserAccount.Status are both active.
public class UniversityAdminService
{
    private const string NameMobileMessage = "English name and mobile are required.";
    private const int RecentActivityCount = 5;

    private readonly UsmsDbContext _db;
    private readonly NewPersonService _newPeople;
    private readonly IPasswordHasher<UserAccount> _hasher;

    public UniversityAdminService(UsmsDbContext db, NewPersonService newPeople, IPasswordHasher<UserAccount> hasher)
    {
        _db = db;
        _newPeople = newPeople;
        _hasher = hasher;
    }

    // ---------- GET /api/university/college-admins ----------
    // search: name, login ID or email; collegeCode; status; sorted by loginID.

    public async Task<PagedResult<CollegeAdminListItemDto>> ListAsync(string? search, string? collegeCode,
        EntityStatus? status, int? page, int? pageSize)
    {
        var (p, size) = Paging.Normalize(page, pageSize);
        var query = _db.CollegeAdmins.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(search))
        {
            var t = search.Trim();
            query = query.Where(a => a.NameEn.Contains(t) || a.UserAccount!.LoginID.Contains(t) || a.UserAccount.Email.Contains(t));
        }
        if (!string.IsNullOrWhiteSpace(collegeCode)) query = query.Where(a => a.CollegeCode == collegeCode);
        if (status == EntityStatus.Active) query = query.Where(a => a.IsActive && a.UserAccount!.Status == EntityStatus.Active);
        if (status == EntityStatus.Inactive) query = query.Where(a => !a.IsActive || a.UserAccount!.Status == EntityStatus.Inactive);

        var total = await query.CountAsync();
        var items = await query
            .OrderBy(a => a.UserAccount!.LoginID)
            .Skip((p - 1) * size).Take(size)
            .Select(a => new CollegeAdminListItemDto
            {
                AdminID = a.PersonID, LoginID = a.UserAccount!.LoginID, NameEn = a.NameEn,
                CollegeCode = a.CollegeCode, CollegeNameEn = a.College.NameEn,
                Email = a.UserAccount.Email, Mobile = a.Mobile, LastSignInAt = a.UserAccount.LastSignInAt,
                Status = a.IsActive && a.UserAccount.Status == EntityStatus.Active ? EntityStatus.Active : EntityStatus.Inactive
            })
            .ToListAsync();

        return new PagedResult<CollegeAdminListItemDto> { Items = items, Page = p, PageSize = size, TotalCount = total };
    }

    // ---------- GET /api/university/college-admins/{adminID} ----------

    public Task<CollegeAdminRecordDto> GetAsync(int adminId) => GetAsync<CollegeAdminRecordDto>(adminId);

    private async Task<T> GetAsync<T>(int adminId) where T : CollegeAdminRecordDto, new()
    {
        var a = await _db.CollegeAdmins.AsNoTracking()
            .Where(x => x.PersonID == adminId)
            .Select(x => new
            {
                x.PersonID, x.UserAccount!.LoginID, x.NameEn, x.NameAr, x.UserAccount.Email, x.Mobile,
                x.IsActive, AccountStatus = x.UserAccount.Status, x.UserAccount.CreatedAt, x.UserAccount.LastSignInAt,
                x.CollegeCode, CollegeNameEn = x.College.NameEn,
                DeanName = x.College.DeanStaff != null ? x.College.DeanStaff.NameEn : null,
                Students = x.College.Students.Count(),
                Instructors = x.College.Departments.SelectMany(d => d.StaffMembers)
                    .Count(s => s.StaffType == StaffType.Instructor && s.Status == EntityStatus.Active),
                Departments = x.College.Departments.Count(d => d.Status == EntityStatus.Active)
            })
            .FirstOrDefaultAsync() ?? throw ApiException.NotFound("College Admin not found.");

        // The 14 College Admin permissions; a locked permission counts as on.
        var permissions = await _db.Permissions.AsNoTracking()
            .Where(x => x.Role == UserRole.CollegeAdmin)
            .Select(x => new { On = x.IsEnabled || x.IsLocked })
            .ToListAsync();

        // Recent activity: approved results, published results, corrected grades (Q35), up to 5, newest first.
        var approved = await _db.CourseOfferings.AsNoTracking()
            .Where(o => o.ApprovedByAdminID == adminId && o.ApprovedAt != null)
            .Select(o => new ActivityItemDto { Type = "ResultsApproved", CourseCode = o.Course.Code, OccurredAt = o.ApprovedAt!.Value })
            .ToListAsync();
        var published = await _db.CourseOfferings.AsNoTracking()
            .Where(o => o.PublishedByAdminID == adminId && o.PublishedAt != null)
            .Select(o => new ActivityItemDto { Type = "ResultsPublished", CourseCode = o.Course.Code, OccurredAt = o.PublishedAt!.Value })
            .ToListAsync();
        var corrected = await _db.GradeCorrections.AsNoTracking()
            .Where(c => c.CorrectedByAdminID == adminId)
            .Select(c => new ActivityItemDto { Type = "GradeCorrected", CourseCode = c.Enrollment.Offering.Course.Code, OccurredAt = c.CorrectedAt })
            .ToListAsync();

        return new T
        {
            AdminID = a.PersonID, LoginID = a.LoginID, NameEn = a.NameEn, NameAr = a.NameAr, Email = a.Email, Mobile = a.Mobile,
            Status = a.IsActive && a.AccountStatus == EntityStatus.Active ? EntityStatus.Active : EntityStatus.Inactive,
            CreatedAt = a.CreatedAt, LastSignInAt = a.LastSignInAt,
            College = new AdminCollegeScopeDto
            {
                CollegeCode = a.CollegeCode, NameEn = a.CollegeNameEn, DeanName = a.DeanName,
                Students = a.Students, Instructors = a.Instructors, Departments = a.Departments
            },
            Permissions = new EnabledTotalDto { Enabled = permissions.Count(x => x.On), Total = permissions.Count },
            RecentActivity = approved.Concat(published).Concat(corrected)
                .OrderByDescending(x => x.OccurredAt)
                .Take(RecentActivityCount)
                .ToList()
        };
    }

    // ---------- PUT /api/university/college-admins/{adminID} ----------
    // Body of 9w without nationalID: { nameEn, nameAr, mobile, collegeCode }. Moving an active admin to
    // a college that already has another active admin → 409 college_has_admin (9u).

    public async Task<CollegeAdminRecordDto> UpdateAsync(int adminId, CollegeAdminUpdateRequest body)
    {
        var admin = await _db.CollegeAdmins.FirstOrDefaultAsync(a => a.PersonID == adminId)
                    ?? throw ApiException.NotFound("College Admin not found.");

        var v = new FieldValidator();
        var nameEn = v.Required(body.NameEn, "nameEn", NameMobileMessage, 150);
        var mobile = v.Required(body.Mobile, "mobile", NameMobileMessage, 20);
        var nameAr = v.Required(body.NameAr, "nameAr", "Enter the Arabic name.", 150);
        PersonFieldRules.CheckNameEn(v.Errors, nameEn);
        PersonFieldRules.CheckNameAr(v.Errors, nameAr);
        PersonFieldRules.CheckMobile(v.Errors, "mobile", mobile);
        var collegeCode = body.CollegeCode?.Trim();
        if (string.IsNullOrEmpty(collegeCode)) v.Add("collegeCode", "Choose a college.");
        else if (!await _db.Colleges.AnyAsync(c => c.CollegeCode == collegeCode)) v.Add("collegeCode", "Choose a college.");
        v.ThrowIfAny();

        if (admin.IsActive && collegeCode != admin.CollegeCode)
            await EnsureNoOtherActiveAdminAsync(collegeCode!, adminId);

        admin.NameEn = nameEn!;
        admin.NameAr = nameAr!;
        admin.Mobile = mobile!;
        if (collegeCode != admin.CollegeCode)
        {
            admin.CollegeCode = collegeCode!;
            admin.AssignedAt = CairoTime.Today;
        }
        await _db.SaveChangesAsync();
        return await GetAsync(adminId);
    }

    // ---------- POST /api/university/college-admins (9w final body) ----------
    // { nameEn, nameAr, nationalID, mobile, collegeCode }. AssignedAt today, IsActive true, account Active;
    // DateOfBirth and Gender from the National ID, Nationality "Egyptian"; email built from the name,
    // loginID ADM-<collegeCode>-NNN and temporary password (Q2, Q3, Q4). 409 college_has_admin.

    public async Task<CollegeAdminCreatedDto> CreateAsync(CollegeAdminCreateRequest body)
    {
        var v = new FieldValidator();
        var nameEn = v.Required(body.NameEn, "nameEn", NameMobileMessage, 150);
        var mobile = v.Required(body.Mobile, "mobile", NameMobileMessage, 20);
        var nameAr = v.Required(body.NameAr, "nameAr", "Enter the Arabic name.", 150);
        PersonFieldRules.CheckNameEn(v.Errors, nameEn);
        PersonFieldRules.CheckNameAr(v.Errors, nameAr);
        PersonFieldRules.CheckMobile(v.Errors, "mobile", mobile);
        var nid = NewPersonService.ParseNationalId(body.NationalID, v);
        var collegeCode = body.CollegeCode?.Trim();
        if (string.IsNullOrEmpty(collegeCode) || !await _db.Colleges.AnyAsync(c => c.CollegeCode == collegeCode))
            v.Add("collegeCode", "Choose a college.");
        v.ThrowIfAny();

        await EnsureNoOtherActiveAdminAsync(collegeCode!, 0);
        await _newPeople.EnsureNationalIdFreeAsync(nid!.NationalID);

        var password = NewPersonService.NewTemporaryPassword();
        await using var tx = await _db.Database.BeginTransactionAsync();

        var admin = new CollegeAdmin
        {
            NameEn = nameEn!, NameAr = nameAr!, Mobile = mobile!, NationalID = nid.NationalID,
            DateOfBirth = nid.DateOfBirth, Gender = nid.Gender, Nationality = NewPersonService.Nationality,
            AdminType = AdminType.College, CollegeCode = collegeCode!, IsActive = true, AssignedAt = CairoTime.Today
        };
        var account = new UserAccount
        {
            LoginID = await _newPeople.NextLoginIdAsync(NewPersonService.CollegeAdminPrefix(collegeCode!), 3),
            Email = await _newPeople.GenerateEmailAsync(nameEn!),
            Role = UserRole.CollegeAdmin, Status = EntityStatus.Active, CreatedAt = DateTime.UtcNow
        };
        account.PasswordHash = _hasher.HashPassword(account, password);
        admin.UserAccount = account;
        _db.CollegeAdmins.Add(admin);
        await _db.SaveChangesAsync();
        await tx.CommitAsync();

        var created = await GetAsync<CollegeAdminCreatedDto>(admin.PersonID);
        created.TemporaryPassword = password;
        return created;
    }

    // ---------- POST .../deactivate and .../activate ----------
    // Deactivate sets IsActive = false (sign-in then answers account_inactive).
    // Activate sets IsActive = true and UserAccount.Status = Active; 409 college_has_admin when the
    // college already has another active admin.

    public async Task SetActiveAsync(int adminId, bool active)
    {
        var admin = await _db.CollegeAdmins.Include(a => a.UserAccount).FirstOrDefaultAsync(a => a.PersonID == adminId)
                    ?? throw ApiException.NotFound("College Admin not found.");
        if (active)
        {
            await EnsureNoOtherActiveAdminAsync(admin.CollegeCode, adminId);
            admin.IsActive = true;
            if (admin.UserAccount is not null) admin.UserAccount.Status = EntityStatus.Active;
        }
        else
        {
            admin.IsActive = false;
        }
        await _db.SaveChangesAsync();
    }

    private async Task EnsureNoOtherActiveAdminAsync(string collegeCode, int adminId)
    {
        var other = await _db.CollegeAdmins.AsNoTracking()
            .Where(a => a.CollegeCode == collegeCode && a.IsActive && a.PersonID != adminId)
            .Select(a => new { a.NameEn, College = a.College.NameEn })
            .FirstOrDefaultAsync();
        if (other is null) return;

        var message = $"{other.College} already has an active College Admin ({other.NameEn}). Deactivate or move them first.";
        throw new ApiException(StatusCodes.Status409Conflict, "college_has_admin", message,
            new Dictionary<string, string> { ["collegeCode"] = message });
    }
}
