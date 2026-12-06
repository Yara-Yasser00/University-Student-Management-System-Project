using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using USMS.API.Dtos.Colleges;
using USMS.API.Infrastructure;
using USMS.API.Services.Shared;
using USMS.Data;
using USMS.Data.Entities;
using USMS.Data.Enums;

namespace USMS.API.Services.Colleges;

// College Admin instructors (9p, 9w C2). Only Staff of type Instructor of the admin's college.
public class CollegeInstructorService
{
    private const string NameMessage = "Enter the instructor name and university email.";

    // The ranks the Add / Edit pop-up may send (9w C2).
    private static readonly AcademicRank[] AllowedRanks =
        { AcademicRank.Professor, AcademicRank.AssociateProfessor, AcademicRank.Lecturer };

    private readonly UsmsDbContext _db;
    private readonly ICurrentUser _user;
    private readonly TermService _terms;
    private readonly AcademicRecordService _records;
    private readonly NewPersonService _newPeople;
    private readonly IPasswordHasher<UserAccount> _hasher;

    public CollegeInstructorService(UsmsDbContext db, ICurrentUser user, TermService terms, AcademicRecordService records,
        NewPersonService newPeople, IPasswordHasher<UserAccount> hasher)
    {
        _newPeople = newPeople;
        _hasher = hasher;
        _db = db;
        _user = user;
        _terms = terms;
        _records = records;
    }

    private IQueryable<USMS.Data.Entities.Staff> Instructors(string code)
        => _db.StaffMembers.Where(s => s.Department.CollegeCode == code && s.StaffType == StaffType.Instructor);

    // ---------- GET /api/college/instructors ----------
    // search: name or login ID; departmentID; status; sorted by loginID.

    public async Task<PagedResult<InstructorListItemDto>> ListAsync(string? search, int? departmentId,
        EntityStatus? status, int? page, int? pageSize)
    {
        var code = _user.RequiredCollegeCode;
        var term = await _terms.GetCurrentAsync();
        var (p, size) = Paging.Normalize(page, pageSize);

        var query = Instructors(code).AsNoTracking();
        if (!string.IsNullOrWhiteSpace(search))
        {
            var t = search.Trim();
            query = query.Where(s => s.NameEn.Contains(t) || s.UserAccount!.LoginID.Contains(t));
        }
        if (departmentId is not null) query = query.Where(s => s.DepartmentID == departmentId);
        if (status is not null) query = query.Where(s => s.Status == status);

        var total = await query.CountAsync();
        var items = await query
            .OrderBy(s => s.UserAccount!.LoginID)
            .Skip((p - 1) * size).Take(size)
            .Select(s => new InstructorListItemDto
            {
                StaffID = s.PersonID,
                LoginID = s.UserAccount!.LoginID,
                NameEn = s.NameEn,
                DepartmentID = s.DepartmentID,
                DepartmentName = s.Department.Name,
                AcademicRank = s.AcademicRank,
                Courses = s.TaughtOfferings.Where(o => o.TermID == term.TermID)
                    .OrderBy(o => o.Course.Code)
                    .Select(o => new CourseCodeItemDto { CourseCode = o.Course.Code }).ToList(),
                AdviseeCount = s.AdvisedStudents.Count(),
                Status = s.Status
            })
            .ToListAsync();

        return new PagedResult<InstructorListItemDto> { Items = items, Page = p, PageSize = size, TotalCount = total };
    }

    // ---------- GET /api/college/instructors/{staffID} ----------

    public Task<InstructorRecordDto> GetAsync(int staffId) => GetAsync<InstructorRecordDto>(staffId);

    private async Task<T> GetAsync<T>(int staffId) where T : InstructorRecordDto, new()
    {
        var code = _user.RequiredCollegeCode;
        var term = await _terms.GetCurrentAsync();

        var s = await Instructors(code).AsNoTracking()
            .Where(x => x.PersonID == staffId)
            .Select(x => new
            {
                x.PersonID, x.UserAccount!.LoginID, x.NameEn, x.NameAr, x.UserAccount.Email, x.Mobile,
                x.DepartmentID, DepartmentName = x.Department.Name, x.AcademicRank, x.Specialization, x.Status
            })
            .FirstOrDefaultAsync() ?? throw ApiException.NotFound("Instructor not found.");

        var load = await _db.CourseOfferings.AsNoTracking()
            .Where(o => o.InstructorStaffID == staffId && o.TermID == term.TermID)
            .OrderBy(o => o.Course.Code)
            .Select(o => new
            {
                o.OfferingID, o.Course.Code, o.Course.Name, o.Course.Level, o.Course.CreditHours,
                o.LectureDay, o.LectureStart, o.LectureRoomCode, GroupCount = o.ClassGroups.Count()
            })
            .ToListAsync();

        var advisees = await _db.Students.AsNoTracking()
            .Where(x => x.AdvisorStaffID == staffId)
            .OrderBy(x => x.NameEn)
            .Select(x => new
            {
                x.PersonID, x.UserAccount!.LoginID, x.NameEn, x.Level,
                DepartmentName = x.Department != null ? x.Department.Name : null
            })
            .ToListAsync();
        var records = await _records.GetManyAsync(advisees.Select(a => a.PersonID).ToList());

        return new T
        {
            StaffID = s.PersonID, LoginID = s.LoginID, NameEn = s.NameEn, NameAr = s.NameAr, Email = s.Email,
            Mobile = s.Mobile, DepartmentID = s.DepartmentID, DepartmentName = s.DepartmentName,
            AcademicRank = s.AcademicRank, Specialization = s.Specialization, Status = s.Status,
            Metrics = new InstructorRecordMetricsDto
            {
                CourseCount = load.Count,
                TeachingHours = load.Sum(o => o.CreditHours),
                AdviseeCount = advisees.Count,
                GroupCount = load.Sum(o => o.GroupCount)
            },
            TeachingLoad = load.Select(o => new TeachingLoadDto
            {
                OfferingID = o.OfferingID, CourseCode = o.Code, CourseName = o.Name, Level = o.Level,
                LectureDay = o.LectureDay, LectureStart = o.LectureStart,
                LectureEnd = AcademicRules.LectureEnd(o.LectureStart, o.CreditHours),
                RoomCode = o.LectureRoomCode, GroupCount = o.GroupCount
            }).ToList(),
            Advisees = advisees.Select(a => new InstructorAdviseeDto
            {
                StudentID = a.PersonID, LoginID = a.LoginID, NameEn = a.NameEn, Level = a.Level,
                DepartmentName = a.DepartmentName, CumulativeGPA = records[a.PersonID].CumulativeGPA
            }).ToList()
        };
    }

    // ---------- PUT /api/college/instructors/{staffID} (college.manageInstructors) ----------
    // Body of 9w: { nameEn, nameAr, mobile, departmentID, academicRank, specialization | null }.

    public async Task<InstructorRecordDto> UpdateAsync(int staffId, InstructorUpdateRequest body)
    {
        var code = _user.RequiredCollegeCode;
        var staff = await Instructors(code).FirstOrDefaultAsync(s => s.PersonID == staffId)
                    ?? throw ApiException.NotFound("Instructor not found.");

        var v = new FieldValidator();
        var nameEn = v.Required(body.NameEn, "nameEn", NameMessage, 150);
        var nameAr = v.Required(body.NameAr, "nameAr", "Enter the Arabic name.", 150);
        var mobile = v.Required(body.Mobile, "mobile", "Mobile is required.", 20);
        var specialization = v.Optional(body.Specialization, "specialization", 100);
        PersonFieldRules.CheckNameEn(v.Errors, nameEn);
        PersonFieldRules.CheckNameAr(v.Errors, nameAr);
        PersonFieldRules.CheckMobile(v.Errors, "mobile", mobile);

        if (body.AcademicRank is null || !AllowedRanks.Contains(body.AcademicRank.Value))
            v.Add("academicRank", "Choose Professor, Associate Professor or Lecturer.");

        if (body.DepartmentID is null)
            v.Add("departmentID", "Choose a department.");
        else if (body.DepartmentID != staff.DepartmentID)
        {
            var ok = await _db.Departments.AnyAsync(d => d.DepartmentID == body.DepartmentID && d.CollegeCode == code
                                                         && d.Status == EntityStatus.Active);
            if (!ok) v.Add("departmentID", "Choose an active department of this college.");
            // The head of a department must be an instructor of that department.
            else if (await _db.Departments.AnyAsync(d => d.HeadStaffID == staffId))
                v.Add("departmentID", "This instructor is the head of a department. Choose another head first.");
        }
        v.ThrowIfAny();

        staff.NameEn = nameEn!;
        staff.NameAr = nameAr!;
        staff.Mobile = mobile!;
        staff.DepartmentID = body.DepartmentID!.Value;
        staff.AcademicRank = body.AcademicRank!.Value;
        staff.Specialization = specialization;
        await _db.SaveChangesAsync();

        return await GetAsync(staffId);
    }

    // ---------- POST /api/college/instructors (college.manageInstructors, 9w final body) ----------
    // { nameEn, nameAr, nationalID, mobile, departmentID, academicRank, specialization | null }.
    // StaffType Instructor, Status Active; DateOfBirth and Gender from the National ID, Nationality
    // "Egyptian"; email built from the name, loginID INS-NNNN and temporary password (Q2, Q3, Q4).

    public async Task<InstructorCreatedDto> CreateAsync(InstructorCreateRequest body)
    {
        var code = _user.RequiredCollegeCode;
        var v = new FieldValidator();
        var nameEn = v.Required(body.NameEn, "nameEn", NameMessage, 150);
        var nameAr = v.Required(body.NameAr, "nameAr", "Enter the Arabic name.", 150);
        var mobile = v.Required(body.Mobile, "mobile", "Mobile is required.", 20);
        var specialization = v.Optional(body.Specialization, "specialization", 100);
        PersonFieldRules.CheckNameEn(v.Errors, nameEn);
        PersonFieldRules.CheckNameAr(v.Errors, nameAr);
        PersonFieldRules.CheckMobile(v.Errors, "mobile", mobile);
        var nid = NewPersonService.ParseNationalId(body.NationalID, v);
        if (body.AcademicRank is null || !AllowedRanks.Contains(body.AcademicRank.Value))
            v.Add("academicRank", "Choose Professor, Associate Professor or Lecturer.");
        if (body.DepartmentID is null)
            v.Add("departmentID", "Choose a department.");
        else if (!await _db.Departments.AnyAsync(d => d.DepartmentID == body.DepartmentID && d.CollegeCode == code
                                                      && d.Status == EntityStatus.Active))
            v.Add("departmentID", "Choose an active department of this college.");
        v.ThrowIfAny();
        await _newPeople.EnsureNationalIdFreeAsync(nid!.NationalID);

        var password = NewPersonService.NewTemporaryPassword();
        await using var tx = await _db.Database.BeginTransactionAsync();

        var staff = new Staff
        {
            NameEn = nameEn!, NameAr = nameAr!, Mobile = mobile!, NationalID = nid.NationalID,
            DateOfBirth = nid.DateOfBirth, Gender = nid.Gender, Nationality = NewPersonService.Nationality,
            DepartmentID = body.DepartmentID!.Value, StaffType = StaffType.Instructor,
            AcademicRank = body.AcademicRank!.Value, Specialization = specialization, Status = EntityStatus.Active
        };
        var account = new UserAccount
        {
            LoginID = await _newPeople.NextLoginIdAsync(NewPersonService.InstructorPrefix, 4),
            Email = await _newPeople.GenerateEmailAsync(nameEn!),
            Role = UserRole.Instructor, Status = EntityStatus.Active, CreatedAt = DateTime.UtcNow
        };
        account.PasswordHash = _hasher.HashPassword(account, password);
        staff.UserAccount = account;
        _db.StaffMembers.Add(staff);
        await _db.SaveChangesAsync();
        await tx.CommitAsync();

        var created = await GetAsync<InstructorCreatedDto>(staff.PersonID);
        created.TemporaryPassword = password;
        return created;
    }

    // ---------- POST .../activate and .../deactivate (college.manageInstructors) ----------
    // Staff.Status and UserAccount.Status together; offerings are not touched (Q7).

    public async Task SetStatusAsync(int staffId, EntityStatus status)
    {
        var code = _user.RequiredCollegeCode;
        var staff = await Instructors(code).Include(s => s.UserAccount).FirstOrDefaultAsync(s => s.PersonID == staffId)
                    ?? throw ApiException.NotFound("Instructor not found.");
        staff.Status = status;
        if (staff.UserAccount is not null) staff.UserAccount.Status = status;
        await _db.SaveChangesAsync();
    }
}
