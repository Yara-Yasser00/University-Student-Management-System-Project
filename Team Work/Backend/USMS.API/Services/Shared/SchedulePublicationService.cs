using Microsoft.EntityFrameworkCore;
using USMS.Data;
using USMS.Data.Enums;

namespace USMS.API.Services.Shared;

// Rule C4 (9w): students see the lecture schedule of a level only when the
// SchedulePublication of the college, the term and the level is Published or
// UnpublishedChanges; nothing while Draft (a level without a row counts as not visible).
public class SchedulePublicationService
{
    private static readonly PublicationStatus[] Visible =
        { PublicationStatus.Published, PublicationStatus.UnpublishedChanges };

    private readonly UsmsDbContext _db;

    public SchedulePublicationService(UsmsDbContext db) => _db = db;

    public async Task<HashSet<AcademicLevel>> VisibleLevelsAsync(string collegeCode, int termId)
        => (await _db.SchedulePublications.AsNoTracking()
                .Where(p => p.CollegeCode == collegeCode && p.TermID == termId && Visible.Contains(p.Status))
                .Select(p => p.Level)
                .ToListAsync())
            .ToHashSet();
}
