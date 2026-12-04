using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using USMS.API.Dtos.Shared;
using USMS.API.Infrastructure;
using USMS.Data;
using USMS.Data.Entities;
using USMS.Data.Enums;

namespace USMS.API.Services.Shared;

// Sign-in (sections 2 and 9k, rules 14 "Sign-in errors").
public class AuthService
{
    private const string InvalidCredentialsMessage = "The login ID or password is incorrect.";
    // Also used by AccountStatusMiddleware on every signed-in request.
    public const string AccountInactiveMessage = "This account is inactive. Please contact the college administration.";

    private static readonly Dictionary<string, (string Prefix, UserRole[] Roles)> Portals = new()
    {
        ["student"] = ("ST-", new[] { UserRole.Student }),
        ["instructor"] = ("INS-", new[] { UserRole.Instructor }),
        ["admin"] = ("ADM-", new[] { UserRole.CollegeAdmin, UserRole.UniversityAdmin }),
    };

    private readonly UsmsDbContext _db;
    private readonly TokenService _tokens;
    private readonly IPasswordHasher<UserAccount> _hasher;

    public AuthService(UsmsDbContext db, TokenService tokens, IPasswordHasher<UserAccount> hasher)
    {
        _db = db;
        _tokens = tokens;
        _hasher = hasher;
    }

    public async Task<LoginResponse> LoginAsync(LoginRequest request)
    {
        var loginId = request.LoginID?.Trim();
        var portalKey = request.Portal?.Trim().ToLowerInvariant();

        // 1. Login ID required (a prefix cannot be checked on an empty ID).
        if (string.IsNullOrEmpty(loginId))
            throw new ApiException(StatusCodes.Status400BadRequest, ErrorCodes.LoginIdRequired, "Login ID is required.");

        // 2. Portal: must be one of the three portals.
        if (portalKey is null || !Portals.TryGetValue(portalKey, out var portal))
            throw ApiException.Validation(new Dictionary<string, string>
            {
                ["portal"] = "Portal must be student, instructor or admin."
            });

        // 3. The prefix of the login ID must match the chosen portal (prefix only, no database read).
        if (!loginId.StartsWith(portal.Prefix, StringComparison.OrdinalIgnoreCase))
            throw new ApiException(StatusCodes.Status400BadRequest, ErrorCodes.InvalidLoginId,
                "This ID does not belong to the selected portal.");

        // 4. Password required.
        if (string.IsNullOrEmpty(request.Password))
            throw new ApiException(StatusCodes.Status400BadRequest, ErrorCodes.PasswordRequired, "Password is required.");

        // 5. Unknown login ID or wrong password: one answer for both.
        var account = await _db.UserAccounts
            .Include(a => a.Person)
            .FirstOrDefaultAsync(a => a.LoginID == loginId);

        if (account is null || !portal.Roles.Contains(account.Role))
            throw InvalidCredentials();

        var check = Verify(account, request.Password);
        if (check == PasswordVerificationResult.Failed)
            throw InvalidCredentials();

        // 6. Inactive account, inactive College Admin, or inactive college.
        var collegeCode = await GetCollegeCodeAsync(account);
        if (account.Status != EntityStatus.Active || !await IsActiveForSignInAsync(account, collegeCode))
            throw new ApiException(StatusCodes.Status403Forbidden, ErrorCodes.AccountInactive,
                AccountInactiveMessage);

        if (check == PasswordVerificationResult.SuccessRehashNeeded)
            account.PasswordHash = _hasher.HashPassword(account, request.Password);

        account.LastSignInAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        var (token, expiresAt) = _tokens.Create(account.PersonID, account.LoginID, account.Role, collegeCode);

        return new LoginResponse
        {
            Token = token,
            ExpiresAt = expiresAt,
            User = ToUserDto(account, collegeCode)
        };
    }

    // GET /api/auth/me
    public async Task<AuthUserDto> GetMeAsync(string loginId)
    {
        var account = await _db.UserAccounts.AsNoTracking()
            .Include(a => a.Person)
            .FirstOrDefaultAsync(a => a.LoginID == loginId)
            ?? throw new ApiException(StatusCodes.Status401Unauthorized, ErrorCodes.Unauthorized, "Please sign in.");

        return ToUserDto(account, await GetCollegeCodeAsync(account));
    }

    // A placeholder hash (test data before the Development startup) is not valid Base64,
    // so it is treated as a wrong password instead of an error.
    private PasswordVerificationResult Verify(UserAccount account, string password)
    {
        try { return _hasher.VerifyHashedPassword(account, account.PasswordHash, password); }
        catch (FormatException) { return PasswordVerificationResult.Failed; }
    }

    private static ApiException InvalidCredentials()
        => new(StatusCodes.Status401Unauthorized, ErrorCodes.InvalidCredentials, InvalidCredentialsMessage);

    private static AuthUserDto ToUserDto(UserAccount account, string? collegeCode) => new()
    {
        LoginID = account.LoginID,
        Role = account.Role,
        PersonID = account.PersonID,
        NameEn = account.Person.NameEn,
        Email = account.Email,
        CollegeCode = collegeCode
    };

    // College of the person: Student.CollegeCode, Staff → Department.CollegeCode,
    // CollegeAdmin.CollegeCode; null for the University Admin (9b point 1).
    private async Task<string?> GetCollegeCodeAsync(UserAccount account)
    {
        var id = account.PersonID;
        return account.Role switch
        {
            UserRole.Student => await _db.Students.Where(s => s.PersonID == id).Select(s => s.CollegeCode).FirstOrDefaultAsync(),
            UserRole.Instructor => await _db.StaffMembers.Where(s => s.PersonID == id).Select(s => s.Department.CollegeCode).FirstOrDefaultAsync(),
            UserRole.CollegeAdmin => await _db.CollegeAdmins.Where(a => a.PersonID == id).Select(a => a.CollegeCode).FirstOrDefaultAsync(),
            _ => null
        };
    }

    // College Admin IsActive must be true (9k), and users of an inactive college get
    // account_inactive at sign-in (9w, Q34). The University Admin has no college.
    private async Task<bool> IsActiveForSignInAsync(UserAccount account, string? collegeCode)
    {
        if (account.Role == UserRole.UniversityAdmin) return true;

        if (account.Role == UserRole.CollegeAdmin)
        {
            var isActive = await _db.CollegeAdmins
                .Where(a => a.PersonID == account.PersonID)
                .Select(a => a.IsActive)
                .FirstOrDefaultAsync();
            if (!isActive) return false;
        }

        if (collegeCode is null) return false;

        var collegeStatus = await _db.Colleges
            .Where(c => c.CollegeCode == collegeCode)
            .Select(c => c.Status)
            .FirstOrDefaultAsync();
        return collegeStatus == EntityStatus.Active;
    }
}
