using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using USMS.Data;

namespace USMS.API.Infrastructure;

// Format rules of the person fields (mobile, emergency phone, city, Arabic and English names).
// Each check adds one error under its field key only when the value is present and the field
// has no error yet (so "required" and "at most N characters" keep their own messages).
public static class PersonFieldRules
{
    public const string MobileMessage = "Enter a valid Egyptian mobile number (11 digits starting with 010, 011, 012 or 015).";
    public const string CityMessage = "The city must contain letters only.";
    public const string NameArMessage = "Enter the name in Arabic letters.";
    public const string NameEnMessage = "Enter the name in English letters.";
    public const string MobileTakenMessage = "This mobile number is already used by another account.";

    // Arabic letters (hamza to yeh, harakat, superscript alef, extended letters); no Arabic digits or punctuation.
    private const string ArabicLetters = "ء-غـ-ْٰ-ۓ";

    private static readonly Regex Mobile = new(@"^01[0125][0-9]{8}$", RegexOptions.CultureInvariant);
    private static readonly Regex City = new($"^[A-Za-z{ArabicLetters} ]+$", RegexOptions.CultureInvariant);
    private static readonly Regex NameAr = new($"^[{ArabicLetters} ]+$", RegexOptions.CultureInvariant);
    private static readonly Regex NameEn = new(@"^[A-Za-z .'\-]+$", RegexOptions.CultureInvariant);

    public static void CheckMobile(IDictionary<string, string> errors, string field, string? value)
        => Check(errors, field, value, Mobile, MobileMessage);

    public static void CheckCity(IDictionary<string, string> errors, string? value)
        => Check(errors, "city", value, City, CityMessage);

    public static void CheckNameAr(IDictionary<string, string> errors, string? value)
        => Check(errors, "nameAr", value, NameAr, NameArMessage);

    public static void CheckNameEn(IDictionary<string, string> errors, string? value)
        => Check(errors, "nameEn", value, NameEn, NameEnMessage);

    private static void Check(IDictionary<string, string> errors, string field, string? value, Regex rule, string message)
    {
        if (string.IsNullOrEmpty(value) || errors.ContainsKey(field)) return;
        if (!rule.IsMatch(value)) errors[field] = message;
    }

    // A student's mobile must not be the Mobile of any other person (guardian and emergency numbers may repeat).
    public static async Task CheckStudentMobileFreeAsync(UsmsDbContext db, IDictionary<string, string> errors,
        string? mobile, int exceptPersonId)
    {
        if (string.IsNullOrEmpty(mobile) || errors.ContainsKey("mobile")) return;
        if (await db.People.AnyAsync(p => p.Mobile == mobile && p.PersonID != exceptPersonId))
            errors["mobile"] = MobileTakenMessage;
    }
}
