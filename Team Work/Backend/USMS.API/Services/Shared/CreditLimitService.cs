using System.Globalization;
using Microsoft.EntityFrameworkCore;
using USMS.API.Infrastructure;
using USMS.Data;

namespace USMS.API.Services.Shared;

public class CreditLimit
{
    public int Max { get; init; }
    public string BandLabel { get; init; } = null!;
}

// Credit limit from the CreditLoadRule rows of the college (9d, 9j):
// the band whose GPA range holds the cumulative GPA; no GPA yet = the middle band
// limit with the label "No GPA yet".
public class CreditLimitService
{
    private const string NoGpaLabel = "No GPA yet";

    private readonly UsmsDbContext _db;

    public CreditLimitService(UsmsDbContext db) => _db = db;

    public async Task<CreditLimit> GetAsync(string collegeCode, decimal? cumulativeGpa)
    {
        var bands = await _db.CreditLoadRules.AsNoTracking()
            .Where(r => r.CollegeCode == collegeCode)
            .OrderBy(r => r.MinGPA)
            .ToListAsync();

        if (bands.Count == 0)
            throw new InvalidOperationException($"College {collegeCode} has no credit-load rules.");

        var band = cumulativeGpa is null
            ? bands[(bands.Count - 1) / 2]
            : bands.FirstOrDefault(b => cumulativeGpa >= b.MinGPA && cumulativeGpa <= b.MaxGPA)
              ?? bands.LastOrDefault(b => cumulativeGpa >= b.MinGPA)
              ?? bands[0];

        // No GPA yet: the middle band's limit with its own label.
        var label = cumulativeGpa is null ? NoGpaLabel : BandLabel(bands, bands.IndexOf(band));
        return new CreditLimit { Max = band.MaxCreditHours, BandLabel = label };
    }

    // Label built from the CreditLoadRule rows:
    // lowest band "GPA below 2.00" (the next band's MinGPA), top band "GPA 3.00 and above",
    // any band between "GPA 2.00–2.99".
    private static string BandLabel(List<USMS.Data.Entities.CreditLoadRule> bands, int index)
    {
        var band = bands[index];
        var c = CultureInfo.InvariantCulture;
        if (bands.Count > 1 && index == 0)
            return string.Create(c, $"GPA below {bands[1].MinGPA:0.00}");
        if (index == bands.Count - 1)
            return string.Create(c, $"GPA {band.MinGPA:0.00} and above");
        return string.Create(c, $"GPA {band.MinGPA:0.00}–{band.MaxGPA:0.00}");
    }
}
