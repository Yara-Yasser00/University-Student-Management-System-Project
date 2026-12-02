using Microsoft.EntityFrameworkCore;
using USMS.API.Infrastructure;
using USMS.Data;
using USMS.Data.Enums;

namespace USMS.API.Services.Shared;

public class RegistrationState
{
    public bool HasPeriod { get; init; }
    public string Status { get; init; } = "Closed"; // Scheduled / Open / Closed
    public DateOnly? OpensAt { get; init; }
    public DateOnly? ClosesAt { get; init; }
    public ManualOverride ManualOverride { get; init; } = ManualOverride.None;
    public int? DaysUntilChange { get; init; }
    public bool IsOpen => Status == "Open";
}

// Registration status (section 8, 9o, 9r, 9w Q18): computed from RegistrationPeriod.
// ForcedOpen → Open, ForcedClosed → Closed; otherwise by the dates in Cairo time:
// open from the start of the opening day to the end of the closing day.
// No period row for the term → Closed.
public class RegistrationPeriodService
{
    private readonly UsmsDbContext _db;

    public RegistrationPeriodService(UsmsDbContext db) => _db = db;

    public async Task<RegistrationState> GetAsync(string collegeCode, int termId)
    {
        var period = await _db.RegistrationPeriods.AsNoTracking()
            .FirstOrDefaultAsync(p => p.CollegeCode == collegeCode && p.TermID == termId);

        if (period is null) return new RegistrationState { HasPeriod = false, Status = "Closed" };

        var opens = DateOnly.FromDateTime(period.RegistrationOpens);
        var closes = DateOnly.FromDateTime(period.RegistrationCloses);
        var today = CairoTime.Today;

        string status;
        int? days = null;
        switch (period.ManualOverride)
        {
            case ManualOverride.ForcedOpen: status = "Open"; break;
            case ManualOverride.ForcedClosed: status = "Closed"; break;
            default:
                if (today < opens) { status = "Scheduled"; days = opens.DayNumber - today.DayNumber; }
                else if (today <= closes) { status = "Open"; days = closes.DayNumber - today.DayNumber; }
                else status = "Closed";
                break;
        }

        return new RegistrationState
        {
            HasPeriod = true,
            Status = status,
            OpensAt = opens,
            ClosesAt = closes,
            ManualOverride = period.ManualOverride,
            DaysUntilChange = days
        };
    }
}
