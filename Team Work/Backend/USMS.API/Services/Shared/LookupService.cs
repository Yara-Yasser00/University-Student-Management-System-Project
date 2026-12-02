using Microsoft.EntityFrameworkCore;
using USMS.API.Dtos.Shared;
using USMS.API.Infrastructure;
using USMS.Data;
using USMS.Data.Enums;

namespace USMS.API.Services.Shared;

// Shared lookups (section 2 "terms/current", section 7, 9b point 6, 9s "lookups/terms").
public class LookupService
{
    private readonly UsmsDbContext _db;
    private readonly ICurrentUser _user;

    public LookupService(UsmsDbContext db, ICurrentUser user)
    {
        _db = db;
        _user = user;
    }

    public async Task<CurrentTermDto> GetCurrentTermAsync()
    {
        return await _db.AcademicTerms.AsNoTracking()
            .Where(t => t.IsCurrent)
            .Select(t => new CurrentTermDto
            {
                TermID = t.TermID,
                AcademicYear = t.AcademicYear,
                TermName = t.TermName
            })
            .FirstOrDefaultAsync()
            ?? throw ApiException.NotFound("No current term is set.");
    }

    // Newest first. withResults=true: only terms with at least one published course result.
    public async Task<List<TermLookupDto>> GetTermsAsync(bool withResults)
    {
        var query = _db.AcademicTerms.AsNoTracking();
        if (withResults)
            query = query.Where(t => t.CourseOfferings.Any(o => o.ResultStatus == ResultStatus.Published));

        return await query
            .OrderByDescending(t => t.StartDate)
            .Select(t => new TermLookupDto
            {
                TermID = t.TermID,
                AcademicYear = t.AcademicYear,
                TermName = t.TermName,
                IsCurrent = t.IsCurrent
            })
            .ToListAsync();
    }

    public Task<List<CollegeLookupDto>> GetCollegesAsync()
        => _db.Colleges.AsNoTracking()
            .OrderBy(c => c.CollegeCode)
            .Select(c => new CollegeLookupDto { CollegeCode = c.CollegeCode, NameEn = c.NameEn })
            .ToListAsync();

    // Active departments, optionally of one college.
    public Task<List<DepartmentLookupDto>> GetDepartmentsAsync(string? collegeCode)
    {
        var query = _db.Departments.AsNoTracking().Where(d => d.Status == EntityStatus.Active);
        if (!string.IsNullOrWhiteSpace(collegeCode))
            query = query.Where(d => d.CollegeCode == collegeCode);

        return query
            .OrderBy(d => d.CollegeCode).ThenBy(d => d.Code)
            .Select(d => new DepartmentLookupDto
            {
                DepartmentID = d.DepartmentID,
                CollegeCode = d.CollegeCode,
                Code = d.Code,
                Name = d.Name
            })
            .ToListAsync();
    }

    // A College Admin gets the rooms of the college plus the shared rooms (no college);
    // the other roles get every room.
    public Task<List<RoomLookupDto>> GetRoomsAsync()
    {
        var query = _db.Rooms.AsNoTracking();
        if (_user.Role == UserRole.CollegeAdmin)
        {
            var college = _user.RequiredCollegeCode;
            query = query.Where(r => r.CollegeCode == null || r.CollegeCode == college);
        }

        return query
            .OrderBy(r => r.RoomCode)
            .Select(r => new RoomLookupDto
            {
                RoomCode = r.RoomCode,
                Building = r.Building,
                Type = r.Type,
                Capacity = r.Capacity,
                CollegeCode = r.CollegeCode
            })
            .ToListAsync();
    }

    public Task<List<GradeScaleDto>> GetGradeScaleAsync()
        => _db.GradeScales.AsNoTracking()
            .OrderByDescending(g => g.MinTotal)
            .Select(g => new GradeScaleDto { Letter = g.Letter, MinTotal = g.MinTotal, GradePoints = g.GradePoints })
            .ToListAsync();
}
