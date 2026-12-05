using Microsoft.EntityFrameworkCore;
using USMS.API.Dtos.Students;
using USMS.API.Dtos.Universities;
using USMS.API.Infrastructure;
using USMS.API.Services.Shared;
using USMS.Data;
using USMS.Data.Entities;
using USMS.Data.Enums;

// Namespace "Universities" (plural), the same pattern as the other role folders.
namespace USMS.API.Services.Universities;

// University Admin dashboard (9t) and colleges (9t, Q30, Q31, Q33, Q34, Q38).
// The numbers use the same rules as the College Admin pages: students = all students of the college,
// instructors = active Instructors, departments and courses = active ones, students by department
// from StudentsByDepartment, success rate from SuccessRateService, registration status from
// RegistrationPeriodService.
public class UniversityCollegeService
{
    private const string NameMessage = "College name, code and dean are required.";
    private const string CreateNameMessage = "College name and code are required.";

    private readonly UsmsDbContext _db;
    private readonly ICurrentUser _user;
    private readonly TermService _terms;
    private readonly RegistrationPeriodService _periods;
    private readonly SuccessRateService _successRates;

    public UniversityCollegeService(UsmsDbContext db, ICurrentUser user, TermService terms,
        RegistrationPeriodService periods, SuccessRateService successRates)
    {
        _db = db;
        _user = user;
        _terms = terms;
        _periods = periods;
        _successRates = successRates;
    }

    // Counts of every college in one pass.
    private class CollegeCounts
    {
        public string CollegeCode { get; init; } = null!;
        public string NameEn { get; init; } = null!;
        public EntityStatus Status { get; init; }
        public string? DeanName { get; init; }
        public int Students { get; init; }
        public int Instructors { get; init; }
        public int Departments { get; init; }
        public int Courses { get; init; }
        public string? AdminName { get; init; }
    }

    private Task<List<CollegeCounts>> CountsAsync()
        => _db.Colleges.AsNoTracking()
            .OrderBy(c => c.CollegeCode)
            .Select(c => new CollegeCounts
            {
                CollegeCode = c.CollegeCode,
                NameEn = c.NameEn,
                Status = c.Status,
                DeanName = c.DeanStaff != null ? c.DeanStaff.NameEn : null,
                Students = c.Students.Count(),
                Instructors = c.Departments.SelectMany(d => d.StaffMembers)
                    .Count(s => s.StaffType == StaffType.Instructor && s.Status == EntityStatus.Active),
                Departments = c.Departments.Count(d => d.Status == EntityStatus.Active),
                Courses = c.Courses.Count(x => x.Status == EntityStatus.Active),
                AdminName = c.CollegeAdmins.Where(a => a.IsActive).Select(a => a.NameEn).FirstOrDefault()
            })
            .ToListAsync();

    // Levels whose schedule is not Published (a level with no row counts too), per college.
    private async Task<Dictionary<string, int>> UnpublishedLevelsAsync(int termId)
    {
        var published = await _db.SchedulePublications.AsNoTracking()
            .Where(p => p.TermID == termId && p.Status == PublicationStatus.Published)
            .GroupBy(p => p.CollegeCode)
            .Select(g => new { g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.Key, x => x.Count);
        var levels = Enum.GetValues<AcademicLevel>().Length;
        return (await _db.Colleges.Select(c => c.CollegeCode).ToListAsync())
            .ToDictionary(c => c, c => levels - published.GetValueOrDefault(c));
    }

    private async Task<Dictionary<string, int>> AwaitingApprovalAsync(int termId)
        => await _db.CourseOfferings.AsNoTracking()
            .Where(o => o.TermID == termId && o.ResultStatus == ResultStatus.Submitted)
            .GroupBy(o => o.Course.CollegeCode)
            .Select(g => new { g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.Key, x => x.Count);

    // Success rate of the last term with published results of the college (9t), null when none.
    private async Task<SuccessRate?> LastTermRateAsync(string collegeCode)
    {
        var termId = await _successRates.LastPublishedTermIdAsync(collegeCode);
        if (termId is null) return null;
        return (await _successRates.ForTermAsync(termId.Value, collegeCode)).GetValueOrDefault(collegeCode);
    }

    // ---------- GET /api/university/dashboard ----------

    public async Task<UniversityDashboardDto> DashboardAsync()
    {
        var term = await _terms.GetCurrentAsync();
        var adminId = _user.PersonID;
        var adminName = await _db.UniversityAdmins.Where(a => a.PersonID == adminId).Select(a => a.NameEn).FirstAsync();
        var colleges = await CountsAsync();
        var unpublished = await UnpublishedLevelsAsync(term.TermID);
        var awaiting = await AwaitingApprovalAsync(term.TermID);

        var cards = new List<CollegeCardDto>();
        foreach (var c in colleges)
        {
            var state = await _periods.GetAsync(c.CollegeCode, term.TermID);
            cards.Add(new CollegeCardDto
            {
                CollegeCode = c.CollegeCode, NameEn = c.NameEn, Status = c.Status, AdminName = c.AdminName,
                Students = c.Students, Instructors = c.Instructors, Departments = c.Departments,
                SuccessRate = (await LastTermRateAsync(c.CollegeCode))?.Percent,
                RegistrationStatus = state.HasPeriod ? state.Status : null
            });
        }

        // Needs attention: active colleges without an active admin, Submitted results, unpublished
        // levels (only when the count is above 0), and deactivated colleges.
        var attention = new List<UniversityAttentionDto>();
        foreach (var c in colleges)
        {
            if (c.Status == EntityStatus.Inactive)
            {
                attention.Add(new UniversityAttentionDto
                {
                    Type = "CollegeDeactivated", CollegeCode = c.CollegeCode, Count = null,
                    Message = $"{c.NameEn} is deactivated"
                });
                continue;
            }
            if (c.AdminName is null)
                attention.Add(new UniversityAttentionDto
                {
                    Type = "CollegeWithoutAdmin", CollegeCode = c.CollegeCode, Count = null,
                    Message = $"{c.NameEn} has no active College Admin"
                });
            if (awaiting.GetValueOrDefault(c.CollegeCode) > 0)
                attention.Add(new UniversityAttentionDto
                {
                    Type = "ResultsAwaitingApproval", CollegeCode = c.CollegeCode, Count = awaiting[c.CollegeCode],
                    Message = $"{c.NameEn}: course results waiting for approval"
                });
            if (unpublished[c.CollegeCode] > 0)
                attention.Add(new UniversityAttentionDto
                {
                    Type = "SchedulesUnpublished", CollegeCode = c.CollegeCode, Count = unpublished[c.CollegeCode],
                    Message = $"{c.NameEn}: level schedules not published"
                });
        }

        return new UniversityDashboardDto
        {
            Admin = new AdminNameOnlyDto { NameEn = adminName },
            Term = new TermLabelDto { AcademicYear = term.AcademicYear, TermName = term.TermName },
            Totals = new UniversityTotalsDto
            {
                Colleges = colleges.Count,
                ActiveColleges = colleges.Count(c => c.Status == EntityStatus.Active),
                Students = colleges.Sum(c => c.Students),
                Instructors = colleges.Sum(c => c.Instructors),
                Courses = colleges.Sum(c => c.Courses)
            },
            Colleges = cards,
            NeedsAttention = attention
        };
    }

    // ---------- GET /api/university/colleges ----------
    // search: name, code or dean name; sorted by code.

    public async Task<PagedResult<CollegeListItemDto>> ListAsync(string? search, int? page, int? pageSize)
    {
        var (p, size) = Paging.Normalize(page, pageSize);
        var query = _db.Colleges.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(search))
        {
            var t = search.Trim();
            query = query.Where(c => c.NameEn.Contains(t) || c.CollegeCode.Contains(t)
                                     || (c.DeanStaff != null && c.DeanStaff.NameEn.Contains(t)));
        }

        var total = await query.CountAsync();
        var items = await query
            .OrderBy(c => c.CollegeCode)
            .Skip((p - 1) * size).Take(size)
            .Select(c => new CollegeListItemDto
            {
                CollegeCode = c.CollegeCode,
                NameEn = c.NameEn,
                DeanName = c.DeanStaff != null ? c.DeanStaff.NameEn : null,
                AdminName = c.CollegeAdmins.Where(a => a.IsActive).Select(a => a.NameEn).FirstOrDefault(),
                DepartmentCount = c.Departments.Count(d => d.Status == EntityStatus.Active),
                StudentCount = c.Students.Count(),
                Status = c.Status
            })
            .ToListAsync();

        return new PagedResult<CollegeListItemDto> { Items = items, Page = p, PageSize = size, TotalCount = total };
    }

    // ---------- GET /api/university/colleges/{collegeCode} ----------

    public async Task<CollegeRecordDto> GetAsync(string collegeCode)
    {
        var term = await _terms.GetCurrentAsync();
        var c = await _db.Colleges.AsNoTracking()
            .Where(x => x.CollegeCode == collegeCode)
            .Select(x => new
            {
                x.CollegeCode, x.NameEn, x.NameAr, x.EstablishedYear, x.Status, x.DeanStaffID,
                DeanName = x.DeanStaff != null ? x.DeanStaff.NameEn : null
            })
            .FirstOrDefaultAsync() ?? throw ApiException.NotFound("College not found.");
        var counts = (await CountsAsync()).First(x => x.CollegeCode == collegeCode);

        var admin = await _db.CollegeAdmins.AsNoTracking()
            .Where(a => a.CollegeCode == collegeCode && a.IsActive)
            .Select(a => new CollegeAdminCardDto
            {
                AdminID = a.PersonID, LoginID = a.UserAccount!.LoginID, NameEn = a.NameEn,
                Email = a.UserAccount.Email, Mobile = a.Mobile
            })
            .FirstOrDefaultAsync();

        var students = await _db.Students.AsNoTracking()
            .Where(s => s.CollegeCode == collegeCode)
            .Select(s => new StudentsByDepartment.StudentRef(s.Level, s.DepartmentID))
            .ToListAsync();
        var departments = await _db.Departments.AsNoTracking()
            .Where(d => d.CollegeCode == collegeCode)
            .Select(d => new StudentsByDepartment.DepartmentRef(d.DepartmentID, d.Code, d.Name, d.Status))
            .ToListAsync();

        var state = await _periods.GetAsync(collegeCode, term.TermID);
        var exams = await _db.ExamPublications.AsNoTracking()
            .Where(p => p.CollegeCode == collegeCode && p.TermID == term.TermID)
            .ToDictionaryAsync(p => p.ExamType, p => p.Status);
        var rate = await LastTermRateAsync(collegeCode);

        return new CollegeRecordDto
        {
            CollegeCode = c.CollegeCode, NameEn = c.NameEn, NameAr = c.NameAr, EstablishedYear = c.EstablishedYear,
            Status = c.Status, DeanStaffID = c.DeanStaffID, DeanName = c.DeanName, Admin = admin,
            Metrics = new CollegeRecordMetricsDto
            {
                Students = counts.Students, Instructors = counts.Instructors, Courses = counts.Courses, Departments = counts.Departments
            },
            GeneralDivisionCount = StudentsByDepartment.GeneralDivisionCount(students),
            StudentsByDepartment = StudentsByDepartment.Rows(departments, students)
                .Select(r => new DepartmentStudentsDto { DepartmentID = r.DepartmentID, Name = r.Name, Count = r.Count }).ToList(),
            StudentsByLevel = Enum.GetValues<AcademicLevel>()
                .Select(l => new LevelStudentsDto { Level = l, Count = students.Count(s => s.Level == l) }).ToList(),
            TermStatus = new TermStatusDto
            {
                Registration = state.HasPeriod
                    ? new TermRegistrationDto
                    {
                        Status = state.Status,
                        DaysUntilChange = state.Status == "Closed" || state.ManualOverride != ManualOverride.None ? null : state.DaysUntilChange
                    }
                    : null,
                UnpublishedScheduleLevels = (await UnpublishedLevelsAsync(term.TermID))[collegeCode],
                Exams = new TermExamsDto
                {
                    Midterm = exams.TryGetValue(ExamType.Midterm, out var m) ? m : null,
                    Final = exams.TryGetValue(ExamType.Final, out var f) ? f : null
                },
                ResultsAwaitingApproval = (await AwaitingApprovalAsync(term.TermID)).GetValueOrDefault(collegeCode)
            },
            SuccessRate = rate is null ? null : new CollegeSuccessRateDto
            {
                Percent = rate.Percent, Assessed = rate.Assessed, Passed = rate.Passed, Failed = rate.Failed
            }
        };
    }

    // ---------- GET /api/university/colleges/{collegeCode}/instructors (Q38) ----------

    public async Task<List<CollegeInstructorDto>> InstructorsAsync(string collegeCode)
    {
        if (!await _db.Colleges.AnyAsync(c => c.CollegeCode == collegeCode))
            throw ApiException.NotFound("College not found.");
        return await _db.StaffMembers.AsNoTracking()
            .Where(s => s.Department.CollegeCode == collegeCode && s.StaffType == StaffType.Instructor && s.Status == EntityStatus.Active)
            .OrderBy(s => s.NameEn)
            .Select(s => new CollegeInstructorDto { StaffID = s.PersonID, NameEn = s.NameEn })
            .ToListAsync();
    }

    // ---------- PUT /api/university/colleges/{collegeCode} ----------
    // collegeCode is not editable (Q30). deanStaffID: an active Instructor of the college or null (Q38).
    // adminID: an active College Admin; one of another college is moved here; the current active admin
    // of this college (when another is chosen, or adminID is null) is deactivated (9t, Q33).

    public async Task<CollegeRecordDto> UpdateAsync(string collegeCode, CollegeUpdateRequest body)
    {
        var college = await _db.Colleges.FirstOrDefaultAsync(c => c.CollegeCode == collegeCode)
                      ?? throw ApiException.NotFound("College not found.");

        var v = new FieldValidator();
        var nameEn = v.Required(body.NameEn, "nameEn", NameMessage, 150);
        var nameAr = v.Required(body.NameAr, "nameAr", "Enter the Arabic name.", 150);
        if (body.EstablishedYear is null || body.EstablishedYear < 1000 || body.EstablishedYear > CairoTime.Today.Year)
            v.Add("establishedYear", "Enter a 4-digit year, not in the future.");

        if (body.DeanStaffID is not null
            && !await _db.StaffMembers.AnyAsync(s => s.PersonID == body.DeanStaffID && s.Department.CollegeCode == collegeCode
                                                     && s.StaffType == StaffType.Instructor && s.Status == EntityStatus.Active))
            v.Add("deanStaffID", "The dean must be an active instructor of this college.");

        CollegeAdmin? chosen = null;
        if (body.AdminID is not null)
        {
            chosen = await _db.CollegeAdmins.Include(a => a.UserAccount).FirstOrDefaultAsync(a => a.PersonID == body.AdminID);
            if (chosen is null || !chosen.IsActive || chosen.UserAccount?.Status != EntityStatus.Active)
                v.Add("adminID", "Choose an active College Admin.");
        }
        v.ThrowIfAny();

        await using var tx = await _db.Database.BeginTransactionAsync();
        college.NameEn = nameEn!;
        college.NameAr = nameAr!;
        college.EstablishedYear = (short)body.EstablishedYear!.Value;
        college.DeanStaffID = body.DeanStaffID;

        // The current active admin of this college steps down when another admin (or none) is chosen.
        var current = await _db.CollegeAdmins.Where(a => a.CollegeCode == collegeCode && a.IsActive).ToListAsync();
        foreach (var a in current.Where(a => a.PersonID != body.AdminID))
            a.IsActive = false;
        // Saved first: the unique index allows one active admin per college at any moment.
        await _db.SaveChangesAsync();

        if (chosen is not null && chosen.CollegeCode != collegeCode)
        {
            chosen.CollegeCode = collegeCode;            // moved from another college
            chosen.AssignedAt = CairoTime.Today;
        }

        await _db.SaveChangesAsync();
        await tx.CommitAsync();
        return await GetAsync(collegeCode);
    }

    // ---------- POST /api/university/colleges (9w final body, Q31, Q32) ----------
    // { collegeCode, nameEn, nameAr, establishedYear, adminID | null }. DeanStaffID null, Status Active,
    // default rules 30 / 72 / 108 / 132 / 80 / 75 and three credit-load rows (12 / 18 / 21) with the GPA
    // ranges of the existing colleges; no RegistrationPeriod. adminID: the same move rule as the PUT.

    private static readonly (decimal Min, decimal Max, byte Hours)[] DefaultCreditLoad =
    {
        (0.00m, 1.99m, 12), (2.00m, 2.99m, 18), (3.00m, 4.00m, 21)
    };

    public async Task<CollegeRecordDto> CreateAsync(CollegeCreateRequest body)
    {
        var v = new FieldValidator();
        var code = v.Required(body.CollegeCode, "collegeCode", CreateNameMessage, 10);
        var nameEn = v.Required(body.NameEn, "nameEn", CreateNameMessage, 150);
        var nameAr = v.Required(body.NameAr, "nameAr", "Enter the Arabic name.", 150);
        if (body.EstablishedYear is null || body.EstablishedYear < 1000 || body.EstablishedYear > CairoTime.Today.Year)
            v.Add("establishedYear", "Enter a 4-digit year, not in the future.");
        if (code is not null && await _db.Colleges.AnyAsync(c => c.CollegeCode == code))
            v.Add("collegeCode", "This college code is already used.");

        CollegeAdmin? chosen = null;
        if (body.AdminID is not null)
        {
            chosen = await _db.CollegeAdmins.Include(a => a.UserAccount).FirstOrDefaultAsync(a => a.PersonID == body.AdminID);
            if (chosen is null || !chosen.IsActive || chosen.UserAccount?.Status != EntityStatus.Active)
                v.Add("adminID", "Choose an active College Admin.");
        }
        v.ThrowIfAny();

        await using var tx = await _db.Database.BeginTransactionAsync();
        _db.Colleges.Add(new College
        {
            CollegeCode = code!, NameEn = nameEn!, NameAr = nameAr!, EstablishedYear = (short)body.EstablishedYear!.Value,
            DeanStaffID = null, Status = EntityStatus.Active,
            SophomoreCredits = 30, JuniorCredits = 72, SeniorCredits = 108, GraduationCredits = 132,
            AttendanceWarningPct = 80, ExamDeprivationPct = 75
        });
        foreach (var band in DefaultCreditLoad)
            _db.CreditLoadRules.Add(new CreditLoadRule
            {
                CollegeCode = code!, MinGPA = band.Min, MaxGPA = band.Max, MaxCreditHours = band.Hours
            });
        await _db.SaveChangesAsync();

        if (chosen is not null)
        {
            chosen.CollegeCode = code!;          // moved from its college (a new college has no admin yet)
            chosen.AssignedAt = CairoTime.Today;
            await _db.SaveChangesAsync();
        }
        await tx.CommitAsync();

        return await GetAsync(code!);
    }

    // ---------- POST .../deactivate and .../activate ----------
    // Users of an inactive college get 403 account_inactive at sign-in (Q34); records are kept.

    public async Task SetStatusAsync(string collegeCode, EntityStatus status)
    {
        var college = await _db.Colleges.FirstOrDefaultAsync(c => c.CollegeCode == collegeCode)
                      ?? throw ApiException.NotFound("College not found.");
        college.Status = status;
        await _db.SaveChangesAsync();
    }
}
