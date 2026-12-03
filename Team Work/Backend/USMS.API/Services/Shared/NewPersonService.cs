using System.Security.Cryptography;
using Microsoft.EntityFrameworkCore;
using USMS.API.Infrastructure;
using USMS.Data;

namespace USMS.API.Services.Shared;

// Shared rules for a new student, instructor or College Admin (9w Q2, Q3, Q4; rules 14 Q39, Q41).
public class NewPersonService
{
    public const string Nationality = "Egyptian";
    private const string EmailDomain = "hurghada.edu";
    private static readonly string[] Titles = { "dr", "prof", "eng", "mr", "mrs", "ms" };

    private readonly UsmsDbContext _db;

    public NewPersonService(UsmsDbContext db) => _db = db;

    // ---------- National ID ----------
    // Exactly 14 digits, Egyptian format: century digit (2 = 1900s, 3 = 2000s), YYMMDD,
    // governorate (2), serial (4, the last of them odd = male, even = female), check digit.
    // Gives DateOfBirth and Gender; an ID that does not give a real past date → 400 under nationalID.

    public record NationalIdInfo(string NationalID, DateOnly DateOfBirth, string Gender);

    public static NationalIdInfo? ParseNationalId(string? value, FieldValidator v)
    {
        const string message = "Enter a valid 14-digit National ID.";
        var id = value?.Trim();
        if (string.IsNullOrEmpty(id))
        {
            v.Add("nationalID", "National ID is required.");
            return null;
        }
        if (id.Length != 14 || !id.All(char.IsAsciiDigit))
        {
            v.Add("nationalID", message);
            return null;
        }

        var century = id[0] switch { '2' => 1900, '3' => 2000, _ => 0 };
        var year = century + int.Parse(id.Substring(1, 2));
        var month = int.Parse(id.Substring(3, 2));
        var day = int.Parse(id.Substring(5, 2));
        if (century == 0 || month is < 1 or > 12 || day < 1 || day > DateTime.DaysInMonth(year, month))
        {
            v.Add("nationalID", message);
            return null;
        }
        var dateOfBirth = new DateOnly(year, month, day);
        if (dateOfBirth > CairoTime.Today)
        {
            v.Add("nationalID", message);
            return null;
        }

        var gender = (id[12] - '0') % 2 == 1 ? "Male" : "Female";
        return new NationalIdInfo(id, dateOfBirth, gender);
    }

    // 409 national_id_taken, also under fieldErrors.nationalID.
    public async Task EnsureNationalIdFreeAsync(string nationalId)
    {
        if (await _db.People.AnyAsync(p => p.NationalID == nationalId))
        {
            const string message = "This National ID is already registered.";
            throw new ApiException(StatusCodes.Status409Conflict, "national_id_taken", message,
                new Dictionary<string, string> { ["nationalID"] = message });
        }
    }

    // ---------- Email (Q39, Q41) ----------
    // First and last word of nameEn after the leading titles (Dr, Prof, Eng, Mr, Mrs, Ms, with or
    // without a dot), lower case, letters only: first.last@hurghada.edu, then first.last2@, 3, …
    // A one-word name gives word@hurghada.edu.

    public static string? EmailBase(string nameEn)
    {
        var words = nameEn.Split(' ', StringSplitOptions.RemoveEmptyEntries)
            .Select(w => new string(w.ToLowerInvariant().Where(char.IsAsciiLetterLower).ToArray()))
            .ToList();

        // Skip leading titles only (a title word is checked before its dot is removed).
        var raw = nameEn.Split(' ', StringSplitOptions.RemoveEmptyEntries).ToList();
        var start = 0;
        while (start < raw.Count && Titles.Contains(raw[start].TrimEnd('.').ToLowerInvariant())) start++;

        var kept = words.Skip(start).Where(w => w.Length > 0).ToList();
        if (kept.Count == 0) return null;
        return kept.Count == 1 ? kept[0] : $"{kept[0]}.{kept[^1]}";
    }

    public async Task<string> GenerateEmailAsync(string nameEn)
    {
        var local = EmailBase(nameEn)
                    ?? throw ApiException.Validation(new Dictionary<string, string> { ["nameEn"] = "Enter the name in English letters." });

        var taken = (await _db.UserAccounts.AsNoTracking()
                .Where(a => a.Email.StartsWith(local))
                .Select(a => a.Email)
                .ToListAsync())
            .Select(e => e.ToLowerInvariant())
            .ToHashSet();

        var candidate = $"{local}@{EmailDomain}";
        for (var n = 2; taken.Contains(candidate); n++)
            candidate = $"{local}{n}@{EmailDomain}";
        return candidate;
    }

    // ---------- Temporary password (Q4) ----------
    // Random, 10 characters, at least one upper-case letter, one lower-case letter and one digit.
    // Returned once in the 201 answer; only its hash is stored.

    public static string NewTemporaryPassword()
    {
        const string upper = "ABCDEFGHJKLMNPQRSTUVWXYZ", lower = "abcdefghijkmnopqrstuvwxyz", digits = "23456789";
        const string all = upper + lower + digits;
        var chars = new char[10];
        chars[0] = upper[RandomNumberGenerator.GetInt32(upper.Length)];
        chars[1] = lower[RandomNumberGenerator.GetInt32(lower.Length)];
        chars[2] = digits[RandomNumberGenerator.GetInt32(digits.Length)];
        for (var i = 3; i < chars.Length; i++) chars[i] = all[RandomNumberGenerator.GetInt32(all.Length)];
        // Shuffle so the three fixed kinds are not always first.
        for (var i = chars.Length - 1; i > 0; i--)
        {
            var j = RandomNumberGenerator.GetInt32(i + 1);
            (chars[i], chars[j]) = (chars[j], chars[i]);
        }
        return new string(chars);
    }

    // ---------- Login ID ----------
    // The next number after the highest one with the same prefix, padded like the test data:
    // ST-<year>-NNNN, INS-NNNN, ADM-<collegeCode>-NNN.

    public async Task<string> NextLoginIdAsync(string prefix, int digits)
    {
        var numbers = (await _db.UserAccounts.AsNoTracking()
                .Where(a => a.LoginID.StartsWith(prefix))
                .Select(a => a.LoginID)
                .ToListAsync())
            .Select(id => int.TryParse(id[prefix.Length..], out var n) ? n : 0);
        var next = numbers.DefaultIfEmpty(0).Max() + 1;
        return prefix + next.ToString(new string('0', digits));
    }

    public static string StudentPrefix(int year) => $"ST-{year}-";
    public const string InstructorPrefix = "INS-";
    public static string CollegeAdminPrefix(string collegeCode) => $"ADM-{collegeCode}-";
}
