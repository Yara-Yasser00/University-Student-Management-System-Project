using Microsoft.EntityFrameworkCore;
using USMS.Data;
using USMS.Data.Enums;

namespace USMS.API.Services.Shared;

// Student.Level from the earned hours (published terms, AcademicRecordService) and the college's
// credit rules: Senior from SeniorCredits, Junior from JuniorCredits, Sophomore from SophomoreCredits,
// otherwise Freshman. The level is only raised, never lowered (a student added as Senior with 0 hours,
// for example a transfer, stays Senior). The department is never changed: a student who reaches Junior or Senior with no
// department keeps DepartmentID null (the College Admin assigns it).
// The raised students are only tracked here; the caller saves them with its action.
public class StudentLevelService
{
    private readonly UsmsDbContext _db;
    private readonly AcademicRecordService _records;

    public StudentLevelService(UsmsDbContext db, AcademicRecordService records)
    {
        _db = db;
        _records = records;
    }

    public static AcademicLevel LevelFor(int earned, byte sophomore, byte junior, byte senior)
        => earned >= senior ? AcademicLevel.Senior
            : earned >= junior ? AcademicLevel.Junior
            : earned >= sophomore ? AcademicLevel.Sophomore
            : AcademicLevel.Freshman;

    // Every student of the college (after PUT /api/college/rules).
    public async Task<int> RecomputeCollegeAsync(string collegeCode)
    {
        var ids = await _db.Students.Where(s => s.CollegeCode == collegeCode).Select(s => s.PersonID).ToListAsync();
        return await RecomputeAsync(collegeCode, ids);
    }

    // The students enrolled in one offering (after results are published or corrected).
    public async Task<int> RecomputeOfferingAsync(int offeringId)
    {
        var rows = await _db.Enrollments.AsNoTracking().Where(e => e.OfferingID == offeringId)
            .Select(e => new { e.StudentID, e.Student.CollegeCode }).ToListAsync();
        if (rows.Count == 0) return 0;
        return await RecomputeAsync(rows[0].CollegeCode, rows.Select(r => r.StudentID).Distinct().ToList());
    }

    // Reads the saved data (call it after the action's own SaveChangesAsync, inside its transaction).
    // Returns the number of students whose level was raised.
    private async Task<int> RecomputeAsync(string collegeCode, List<int> studentIds)
    {
        if (studentIds.Count == 0) return 0;
        var college = await _db.Colleges.AsNoTracking().FirstAsync(c => c.CollegeCode == collegeCode);
        var records = await _records.GetManyAsync(studentIds);
        var students = await _db.Students.Where(s => studentIds.Contains(s.PersonID)).ToListAsync();

        var changed = 0;
        foreach (var student in students)
        {
            var level = LevelFor(records[student.PersonID].TotalEarnedHours,
                college.SophomoreCredits, college.JuniorCredits, college.SeniorCredits);
            if (level <= student.Level) continue;   // never lower (enum order Freshman < Sophomore < Junior < Senior)
            student.Level = level;
            changed++;
        }
        return changed;
    }
}
