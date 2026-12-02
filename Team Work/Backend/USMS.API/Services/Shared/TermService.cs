using Microsoft.EntityFrameworkCore;
using USMS.API.Infrastructure;
using USMS.Data;
using USMS.Data.Entities;

namespace USMS.API.Services.Shared;

// The current academic term (AcademicTerm.IsCurrent).
public class TermService
{
    private readonly UsmsDbContext _db;

    public TermService(UsmsDbContext db) => _db = db;

    public async Task<AcademicTerm> GetCurrentAsync()
        => await _db.AcademicTerms.AsNoTracking().FirstOrDefaultAsync(t => t.IsCurrent)
           ?? throw ApiException.NotFound("No current term is set.");
}
