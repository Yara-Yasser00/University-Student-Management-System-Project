using Microsoft.EntityFrameworkCore;
using USMS.API.Dtos.Colleges;
using USMS.API.Infrastructure;
using USMS.Data;
using USMS.Data.Entities;
using USMS.Data.Enums;

namespace USMS.API.Services.Colleges;

// College Admin departments (9q, Q42). Student counts are Junior and Senior only (section 8);
// instructor counts are active Instructors only (Q10).
public class CollegeDepartmentService
{
    private const string NameCodeMessage = "Enter the department name and code.";
    private const string CodeTakenMessage = "This department code is already used.";

    private static readonly AcademicLevel[] DepartmentLevels = { AcademicLevel.Junior, AcademicLevel.Senior };

    private readonly UsmsDbContext _db;
    private readonly ICurrentUser _user;

    public CollegeDepartmentService(UsmsDbContext db, ICurrentUser user)
    {
        _db = db;
        _user = user;
    }

    // ---------- GET /api/college/departments ----------
    // search: name, code or head name; sorted by code.

    public async Task<PagedResult<DepartmentListItemDto>> ListAsync(string? search, int? page, int? pageSize)
    {
        var code = _user.RequiredCollegeCode;
        var (p, size) = Paging.Normalize(page, pageSize);

        var query = _db.Departments.AsNoTracking().Where(d => d.CollegeCode == code);
        if (!string.IsNullOrWhiteSpace(search))
        {
            var t = search.Trim();
            query = query.Where(d => d.Name.Contains(t) || d.Code.Contains(t)
                                     || (d.HeadStaff != null && d.HeadStaff.NameEn.Contains(t)));
        }

        var total = await query.CountAsync();
        var items = await query
            .OrderBy(d => d.Code)
            .Skip((p - 1) * size).Take(size)
            .Select(d => new DepartmentListItemDto
            {
                DepartmentID = d.DepartmentID,
                Code = d.Code,
                Name = d.Name,
                HeadStaffID = d.HeadStaffID,
                HeadName = d.HeadStaff != null ? d.HeadStaff.NameEn : null,
                StudentCount = d.Students.Count(s => DepartmentLevels.Contains(s.Level)),
                CourseCount = d.DepartmentCourses.Count(),
                InstructorCount = d.StaffMembers.Count(s => s.StaffType == StaffType.Instructor && s.Status == EntityStatus.Active),
                Status = d.Status
            })
            .ToListAsync();

        return new PagedResult<DepartmentListItemDto> { Items = items, Page = p, PageSize = size, TotalCount = total };
    }

    // ---------- GET /api/college/departments/{departmentID} ----------

    public async Task<DepartmentRecordDto> GetAsync(int departmentId)
    {
        var code = _user.RequiredCollegeCode;
        var d = await _db.Departments.AsNoTracking()
            .Where(x => x.DepartmentID == departmentId && x.CollegeCode == code)
            .Select(x => new
            {
                x.DepartmentID, x.Code, x.Name, x.HeadStaffID,
                HeadName = x.HeadStaff != null ? x.HeadStaff.NameEn : null, x.Status
            })
            .FirstOrDefaultAsync() ?? throw ApiException.NotFound("Department not found.");

        var levels = await _db.Students.AsNoTracking()
            .Where(s => s.DepartmentID == departmentId && DepartmentLevels.Contains(s.Level))
            .Select(s => s.Level)
            .ToListAsync();
        var instructors = await _db.StaffMembers.AsNoTracking()
            .Where(s => s.DepartmentID == departmentId && s.StaffType == StaffType.Instructor && s.Status == EntityStatus.Active)
            .OrderBy(s => s.NameEn)
            .Select(s => new DepartmentInstructorDto
            {
                StaffID = s.PersonID, LoginID = s.UserAccount!.LoginID, NameEn = s.NameEn, AcademicRank = s.AcademicRank
            })
            .ToListAsync();
        var courses = await _db.DepartmentCourses.AsNoTracking()
            .Where(dc => dc.DepartmentID == departmentId)
            .OrderBy(dc => dc.Course.Code)
            .Select(dc => new DepartmentCourseItemDto
            {
                CourseID = dc.CourseID, Code = dc.Course.Code, Name = dc.Course.Name, Level = dc.Course.Level,
                CreditHours = dc.Course.CreditHours, ActivityType = dc.Course.ActivityType
            })
            .ToListAsync();

        return new DepartmentRecordDto
        {
            DepartmentID = d.DepartmentID, Code = d.Code, Name = d.Name,
            HeadStaffID = d.HeadStaffID, HeadName = d.HeadName, Status = d.Status,
            Metrics = new DepartmentMetricsDto { Students = levels.Count, Courses = courses.Count, Instructors = instructors.Count },
            StudentsByLevel = Enum.GetValues<AcademicLevel>()
                .Select(l => new LevelOnlyCountDto { Level = l, Count = levels.Count(x => x == l) }).ToList(),
            Instructors = instructors,
            Courses = courses
        };
    }

    // ---------- POST /api/college/departments (college.manageDepartments) ----------
    // headStaffID must be null: a new department has no instructors (Q42).

    public async Task<DepartmentRecordDto> CreateAsync(DepartmentCreateRequest body)
    {
        var code = _user.RequiredCollegeCode;
        var v = new FieldValidator();
        var depCode = v.Required(body.Code, "code", NameCodeMessage, 10);
        var name = v.Required(body.Name, "name", NameCodeMessage, 150);
        if (body.HeadStaffID is not null)
            v.Add("headStaffID", "A new department has no instructors yet. Set the head after adding its instructors.");
        if (depCode is not null && await _db.Departments.AnyAsync(d => d.CollegeCode == code && d.Code == depCode))
            v.Add("code", CodeTakenMessage);
        v.ThrowIfAny();

        var department = new Department { CollegeCode = code, Code = depCode!, Name = name!, Status = EntityStatus.Active };
        _db.Departments.Add(department);
        await _db.SaveChangesAsync();
        return await GetAsync(department.DepartmentID);
    }

    // ---------- PUT /api/college/departments/{departmentID} (college.manageDepartments) ----------
    // The code cannot be edited. The head is an active Instructor of this department and heads one department only.

    public async Task<DepartmentRecordDto> UpdateAsync(int departmentId, DepartmentUpdateRequest body)
    {
        var code = _user.RequiredCollegeCode;
        var department = await _db.Departments.FirstOrDefaultAsync(d => d.DepartmentID == departmentId && d.CollegeCode == code)
                         ?? throw ApiException.NotFound("Department not found.");

        var v = new FieldValidator();
        var name = v.Required(body.Name, "name", NameCodeMessage, 150);
        if (body.HeadStaffID is not null)
        {
            var isMember = await _db.StaffMembers.AnyAsync(s => s.PersonID == body.HeadStaffID && s.DepartmentID == departmentId
                                                                && s.StaffType == StaffType.Instructor && s.Status == EntityStatus.Active);
            if (!isMember)
                v.Add("headStaffID", "The head must be an active instructor of this department.");
            else if (await _db.Departments.AnyAsync(d => d.HeadStaffID == body.HeadStaffID && d.DepartmentID != departmentId))
                v.Add("headStaffID", "This instructor already heads another department.");
        }
        v.ThrowIfAny();

        department.Name = name!;
        department.HeadStaffID = body.HeadStaffID;
        await _db.SaveChangesAsync();
        return await GetAsync(departmentId);
    }

    // ---------- POST .../activate and .../deactivate (college.manageDepartments) ----------
    // No cascade (Q11): students and instructors stay; an inactive department is not offered for new assignments.

    public async Task SetStatusAsync(int departmentId, EntityStatus status)
    {
        var code = _user.RequiredCollegeCode;
        var department = await _db.Departments.FirstOrDefaultAsync(d => d.DepartmentID == departmentId && d.CollegeCode == code)
                         ?? throw ApiException.NotFound("Department not found.");
        department.Status = status;
        await _db.SaveChangesAsync();
    }
}
