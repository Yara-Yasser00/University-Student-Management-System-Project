using Microsoft.EntityFrameworkCore;
using USMS.API.Dtos.Colleges;
using USMS.API.Dtos.Students;
using USMS.API.Infrastructure;
using USMS.API.Services.Shared;
using USMS.Data;
using USMS.Data.Entities;
using USMS.Data.Enums;

namespace USMS.API.Services.Colleges;

// Registration period (9r, Q18, Q32) and academic rules (9r) of the admin's college.
public class CollegeRulesService
{
    private readonly UsmsDbContext _db;
    private readonly ICurrentUser _user;
    private readonly TermService _terms;
    private readonly RegistrationPeriodService _periods;
    private readonly StudentLevelService _levels;

    public CollegeRulesService(UsmsDbContext db, ICurrentUser user, TermService terms, RegistrationPeriodService periods,
        StudentLevelService levels)
    {
        _levels = levels;
        _db = db;
        _user = user;
        _terms = terms;
        _periods = periods;
    }

    // ---------- GET /api/college/registration-period ----------
    // Status and daysUntilChange from the shared RegistrationPeriodService (the student pages use the same).
    // progress: students of each level with a saved registration form this term, out of all students of the level.

    public async Task<RegistrationPeriodDto> GetPeriodAsync()
    {
        var code = _user.RequiredCollegeCode;
        var term = await _terms.GetCurrentAsync();
        var state = await _periods.GetAsync(code, term.TermID);

        var students = await _db.Students.AsNoTracking()
            .Where(s => s.CollegeCode == code)
            .Select(s => new { s.Level, Registered = s.RegistrationForms.Any(f => f.TermID == term.TermID) })
            .ToListAsync();

        return new RegistrationPeriodDto
        {
            Term = new TermLabelDto { AcademicYear = term.AcademicYear, TermName = term.TermName },
            OpensAt = state.OpensAt,
            ClosesAt = state.ClosesAt,
            ManualOverride = state.ManualOverride,
            Status = state.Status,
            DaysUntilChange = state.Status == "Closed" || state.ManualOverride != ManualOverride.None ? null : state.DaysUntilChange,
            Progress = Enum.GetValues<AcademicLevel>().Select(l => new LevelProgressDto
            {
                Level = l,
                Registered = students.Count(s => s.Level == l && s.Registered),
                Total = students.Count(s => s.Level == l)
            }).ToList()
        };
    }

    // ---------- PUT /api/college/registration-period (college.registrationPeriod) ----------
    // Plain dates: opens at the start of opensAt, closes at the end of closesAt (23:59) in Cairo time.
    // The RegistrationPeriod row is created on the first save, with ManualOverride None.

    public async Task<RegistrationPeriodDto> SavePeriodAsync(RegistrationPeriodRequest body)
    {
        var code = _user.RequiredCollegeCode;
        var term = await _terms.GetCurrentAsync();

        var v = new FieldValidator();
        if (body.OpensAt is null) v.Add("opensAt", "Choose the opening date.");
        if (body.ClosesAt is null) v.Add("closesAt", "Choose the closing date.");
        else if (body.OpensAt is not null && body.ClosesAt < body.OpensAt)
            v.Add("closesAt", "The closing date must be on or after the opening date.");
        v.ThrowIfAny();

        var period = await _db.RegistrationPeriods.FirstOrDefaultAsync(p => p.CollegeCode == code && p.TermID == term.TermID);
        if (period is null)
        {
            period = new RegistrationPeriod { CollegeCode = code, TermID = term.TermID, ManualOverride = ManualOverride.None };
            _db.RegistrationPeriods.Add(period);
        }
        period.RegistrationOpens = body.OpensAt!.Value.ToDateTime(new TimeOnly(0, 0));
        period.RegistrationCloses = body.ClosesAt!.Value.ToDateTime(new TimeOnly(23, 59));
        await _db.SaveChangesAsync();

        return await GetPeriodAsync();
    }

    // ---------- POST .../close-now, .../reopen, .../use-dates (college.overrideRegistration) ----------
    // ForcedClosed, ForcedOpen, None. 404 when no period is saved for the term yet.

    public async Task SetOverrideAsync(ManualOverride value)
    {
        var code = _user.RequiredCollegeCode;
        var term = await _terms.GetCurrentAsync();
        var period = await _db.RegistrationPeriods.FirstOrDefaultAsync(p => p.CollegeCode == code && p.TermID == term.TermID)
                     ?? throw ApiException.NotFound("No registration period is set for this term.");
        period.ManualOverride = value;
        await _db.SaveChangesAsync();
    }

    // ---------- GET /api/college/rules ----------

    public async Task<RulesDto> GetRulesAsync()
    {
        var code = _user.RequiredCollegeCode;
        var college = await _db.Colleges.AsNoTracking().FirstAsync(c => c.CollegeCode == code);
        var bands = await _db.CreditLoadRules.AsNoTracking()
            .Where(r => r.CollegeCode == code)
            .OrderBy(r => r.MinGPA)
            .Select(r => new CreditLoadDto { RuleID = r.RuleID, MinGpa = r.MinGPA, MaxGpa = r.MaxGPA, MaxCreditHours = r.MaxCreditHours })
            .ToListAsync();

        return new RulesDto
        {
            LevelProgression = new LevelProgressionDto
            {
                SophomoreCredits = college.SophomoreCredits, JuniorCredits = college.JuniorCredits,
                SeniorCredits = college.SeniorCredits, GraduationCredits = college.GraduationCredits
            },
            CreditLoad = bands,
            Attendance = new AttendanceRulesDto
            {
                WarningPercent = college.AttendanceWarningPct, DeprivationPercent = college.ExamDeprivationPct
            }
        };
    }

    // ---------- PUT /api/college/rules (college.editRules) ----------
    // Only the parts sent are validated and saved. Only maxCreditHours of the credit-load rows changes.

    public async Task<RulesDto> SaveRulesAsync(RulesUpdateRequest body)
    {
        var code = _user.RequiredCollegeCode;
        var college = await _db.Colleges.FirstAsync(c => c.CollegeCode == code);
        var v = new FieldValidator();

        var lp = body.LevelProgression;
        if (lp is not null)
        {
            var ok = lp.SophomoreCredits is > 0 && lp.JuniorCredits is not null && lp.SeniorCredits is not null
                     && lp.GraduationCredits is not null
                     && lp.SophomoreCredits < lp.JuniorCredits && lp.JuniorCredits < lp.SeniorCredits
                     && lp.SeniorCredits < lp.GraduationCredits && lp.GraduationCredits <= byte.MaxValue;
            if (!ok) v.Add("levelProgression", "Each level must start above the previous one, and graduation must be above Senior.");
        }

        var at = body.Attendance;
        if (at is not null)
        {
            if (at.WarningPercent is null || at.DeprivationPercent is null || at.WarningPercent > 100 || at.DeprivationPercent < 0)
                v.Add("attendance", "The warning threshold must be at most 100 and the deprivation threshold at least 0.");
            else if (at.DeprivationPercent >= at.WarningPercent)
                v.Add("attendance", "The deprivation threshold must be below the warning threshold.");
        }

        List<CreditLoadRule> bands = new();
        if (body.CreditLoad is not null)
        {
            bands = await _db.CreditLoadRules.Where(r => r.CollegeCode == code).ToListAsync();
            if (body.CreditLoad.Any(r => r.MaxCreditHours is null || r.MaxCreditHours < 3 || r.MaxCreditHours > 24))
                v.Add("creditLoad", "Maximum credit hours must be between 3 and 24.");
            else if (body.CreditLoad.Any(r => r.RuleID is null || bands.All(b => b.RuleID != r.RuleID)))
                v.Add("creditLoad", "Unknown credit-load rule.");
        }
        v.ThrowIfAny();

        if (lp is not null)
        {
            college.SophomoreCredits = (byte)lp.SophomoreCredits!.Value;
            college.JuniorCredits = (byte)lp.JuniorCredits!.Value;
            college.SeniorCredits = (byte)lp.SeniorCredits!.Value;
            college.GraduationCredits = (byte)lp.GraduationCredits!.Value;
        }
        if (at is not null)
        {
            college.AttendanceWarningPct = (byte)at.WarningPercent!.Value;
            college.ExamDeprivationPct = (byte)at.DeprivationPercent!.Value;
        }
        if (body.CreditLoad is not null)
            foreach (var r in body.CreditLoad)
                bands.First(b => b.RuleID == r.RuleID).MaxCreditHours = (byte)r.MaxCreditHours!.Value;

        // New level rules: Student.Level of every student of the college is recomputed in the same transaction.
        await using var tx = await _db.Database.BeginTransactionAsync();
        await _db.SaveChangesAsync();
        if (lp is not null)
        {
            await _levels.RecomputeCollegeAsync(code);
            await _db.SaveChangesAsync();
        }
        await tx.CommitAsync();
        return await GetRulesAsync();
    }
}
