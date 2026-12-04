using Microsoft.EntityFrameworkCore;
using USMS.Data;
using USMS.Data.Entities;

namespace USMS.API.Services.Shared;

// Mark sheets (limits of the course, stored marks, deprivation) of many enrollments at once,
// for the success rates and statistics (rules 14 "Mark distribution", "FCAI bylaw").
public class MarkSheetService
{
    private readonly DeprivationService _deprivation;

    public MarkSheetService(DeprivationService deprivation) => _deprivation = deprivation;

    // Sheet per EnrollmentID.
    public async Task<Dictionary<int, MarkSheet>> ByEnrollmentAsync(IQueryable<Enrollment> enrollments)
    {
        var rows = await enrollments.AsNoTracking()
            .Select(e => new
            {
                e.EnrollmentID, e.Offering.Course.Name, e.Offering.Course.ActivityType,
                e.AttendanceMark, e.PracticalMark, e.MidtermMark, e.OralMark, e.FinalMark
            })
            .ToListAsync();
        var deprived = await _deprivation.DeprivedAsync(enrollments);

        return rows.ToDictionary(r => r.EnrollmentID, r => MarkSheet.For(r.Name, r.ActivityType,
            new MarkValues(r.AttendanceMark, r.PracticalMark, r.MidtermMark, r.OralMark, r.FinalMark),
            deprived.Contains(r.EnrollmentID)));
    }
}
