using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using USMS.API.Dtos.Colleges;
using USMS.API.Infrastructure;
using USMS.API.Services.Shared;
using USMS.Data;
using USMS.Data.Entities;
using USMS.Data.Enums;

namespace USMS.API.Services.Colleges;

// College Admin students (9p, 9w, Q40). Only students of the admin's college are visible (404 otherwise).
public class CollegeStudentService
{
    private const string NameMessage = "Enter the student name and university email.";
    private const string DepartmentMessage = "Choose a department. Junior and Senior students must belong to a department.";

    private readonly UsmsDbContext _db;
    private readonly ICurrentUser _user;
    private readonly TermService _terms;
    private readonly AcademicRecordService _records;
    private readonly PermissionService _permissions;
    private readonly NewPersonService _newPeople;
    private readonly IPasswordHasher<UserAccount> _hasher;

    public CollegeStudentService(UsmsDbContext db, ICurrentUser user, TermService terms,
        AcademicRecordService records, PermissionService permissions, NewPersonService newPeople,
        IPasswordHasher<UserAccount> hasher)
    {
        _db = db;
        _user = user;
        _terms = terms;
        _records = records;
        _permissions = permissions;
        _newPeople = newPeople;
        _hasher = hasher;
    }

    // ---------- GET /api/college/students ----------
    // search: name or login ID; level; departmentID or general=true (no department); status; sorted by loginID.

    public async Task<PagedResult<StudentListItemDto>> ListAsync(string? search, AcademicLevel? level, int? departmentId,
        bool? general, EntityStatus? status, int? page, int? pageSize)
    {
        var code = _user.RequiredCollegeCode;
        var (p, size) = Paging.Normalize(page, pageSize);

        var query = _db.Students.AsNoTracking().Where(s => s.CollegeCode == code);
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            query = query.Where(s => s.NameEn.Contains(term) || s.UserAccount!.LoginID.Contains(term));
        }
        if (level is not null) query = query.Where(s => s.Level == level);
        if (general == true) query = query.Where(s => s.DepartmentID == null);
        else if (departmentId is not null) query = query.Where(s => s.DepartmentID == departmentId);
        if (status is not null) query = query.Where(s => s.UserAccount!.Status == status);

        var total = await query.CountAsync();
        var rows = await query
            .OrderBy(s => s.UserAccount!.LoginID)
            .Skip((p - 1) * size).Take(size)
            .Select(s => new
            {
                s.PersonID, s.UserAccount!.LoginID, s.NameEn, s.DepartmentID,
                DepartmentName = s.Department != null ? s.Department.Name : null,
                s.Level, s.AdvisorStaffID,
                AdvisorName = s.AdvisorStaff != null ? s.AdvisorStaff.NameEn : null,
                s.UserAccount.Status
            })
            .ToListAsync();

        var records = await _records.GetManyAsync(rows.Select(r => r.PersonID).ToList());

        return new PagedResult<StudentListItemDto>
        {
            Items = rows.Select(r => new StudentListItemDto
            {
                StudentID = r.PersonID, LoginID = r.LoginID, NameEn = r.NameEn,
                DepartmentID = r.DepartmentID, DepartmentName = r.DepartmentName, Level = r.Level,
                AdvisorStaffID = r.AdvisorStaffID, AdvisorName = r.AdvisorName,
                CumulativeGPA = records[r.PersonID].CumulativeGPA,
                EarnedCredits = records[r.PersonID].TotalEarnedHours,
                Status = r.Status
            }).ToList(),
            Page = p,
            PageSize = size,
            TotalCount = total
        };
    }

    // ---------- GET /api/college/students/{studentID} ----------

    public Task<StudentRecordDto> GetAsync(int studentId) => GetAsync<StudentRecordDto>(studentId);

    private async Task<T> GetAsync<T>(int studentId) where T : StudentRecordDto, new()
    {
        var code = _user.RequiredCollegeCode;
        var term = await _terms.GetCurrentAsync();

        var s = await _db.Students.AsNoTracking()
            .Where(x => x.PersonID == studentId && x.CollegeCode == code)
            .Select(x => new
            {
                x.PersonID, x.UserAccount!.LoginID, x.NameEn, x.NameAr, x.UserAccount.Email, x.Mobile,
                x.Gender, x.Nationality, x.DateOfBirth, x.NationalID, x.CollegeCode,
                x.DepartmentID, DepartmentName = x.Department != null ? x.Department.Name : null,
                x.Level, x.AdvisorStaffID, AdvisorName = x.AdvisorStaff != null ? x.AdvisorStaff.NameEn : null,
                x.UserAccount.Status, x.College.GraduationCredits,
                x.GuardianName, x.GuardianOccupation, x.GuardianMobile, x.City,
                x.CertificateType, x.SchoolName, x.GraduationYear, x.PreviousScore
            })
            .FirstOrDefaultAsync() ?? throw ApiException.NotFound("Student not found.");

        var record = await _records.GetAsync(studentId);
        var courses = await _db.Enrollments.AsNoTracking()
            .Where(e => e.StudentID == studentId && e.Offering.TermID == term.TermID)
            .OrderBy(e => e.Offering.Course.Code)
            .Select(e => new
            {
                e.Offering.Course.Code, e.Offering.Course.Name, Instructor = e.Offering.InstructorStaff.NameEn,
                e.Offering.LectureDay, e.Offering.LectureStart, e.Offering.Course.CreditHours
            })
            .ToListAsync();

        return new T
        {
            StudentID = s.PersonID, LoginID = s.LoginID, NameEn = s.NameEn, NameAr = s.NameAr, Email = s.Email,
            Mobile = s.Mobile, Gender = s.Gender, Nationality = s.Nationality, DateOfBirth = s.DateOfBirth,
            NationalIDMasked = NationalIdMask.Mask(s.NationalID), CollegeCode = s.CollegeCode,
            DepartmentID = s.DepartmentID, DepartmentName = s.DepartmentName, Level = s.Level,
            AdvisorStaffID = s.AdvisorStaffID, AdvisorName = s.AdvisorName, Status = s.Status,
            CumulativeGPA = record.CumulativeGPA, EarnedCredits = record.TotalEarnedHours,
            GraduationCredits = s.GraduationCredits,
            RegisteredHours = courses.Sum(c => c.CreditHours),
            GuardianName = s.GuardianName, GuardianOccupation = s.GuardianOccupation, GuardianMobile = s.GuardianMobile,
            City = s.City, CertificateType = s.CertificateType, SchoolName = s.SchoolName,
            GraduationYear = s.GraduationYear, PreviousScore = s.PreviousScore,
            CurrentCourses = courses.Select(c => new StudentCurrentCourseDto
            {
                CourseCode = c.Code, CourseName = c.Name, InstructorName = c.Instructor,
                LectureDay = c.LectureDay, LectureStart = c.LectureStart,
                LectureEnd = AcademicRules.LectureEnd(c.LectureStart, c.CreditHours), CreditHours = c.CreditHours
            }).ToList()
        };
    }

    // ---------- PUT /api/college/students/{studentID} ----------
    // Body of 9w (no email, gender, nationality, date of birth or nationalID).
    // college.assignAdvisors when advisorStaffID changes; college.manageStudents when anything else changes.

    public async Task<StudentRecordDto> UpdateAsync(int studentId, StudentUpdateRequest body)
    {
        var code = _user.RequiredCollegeCode;
        var student = await _db.Students.FirstOrDefaultAsync(s => s.PersonID == studentId && s.CollegeCode == code)
                      ?? throw ApiException.NotFound("Student not found.");

        var v = new FieldValidator();
        var f = ReadFields(body, v);
        if (f.Mobile != student.Mobile) await PersonFieldRules.CheckStudentMobileFreeAsync(_db, v.Errors, f.Mobile, studentId);

        // Permissions: compare with the stored values.
        var advisorChanged = body.AdvisorStaffID != student.AdvisorStaffID;
        var otherChanged = f.NameEn != student.NameEn || f.NameAr != student.NameAr || f.Mobile != student.Mobile
                           || body.DepartmentID != student.DepartmentID || body.Level != student.Level
                           || f.GuardianName != student.GuardianName || f.GuardianOccupation != student.GuardianOccupation
                           || f.GuardianMobile != student.GuardianMobile || f.City != student.City
                           || f.CertificateType != student.CertificateType || f.SchoolName != student.SchoolName
                           || body.GraduationYear != student.GraduationYear || body.PreviousScore != student.PreviousScore;
        if (advisorChanged) await _permissions.EnsureOnAsync("college.assignAdvisors");
        if (otherChanged || !advisorChanged) await _permissions.EnsureOnAsync("college.manageStudents");

        await CheckDepartmentAndAdvisorAsync(body, code, student.DepartmentID, v);
        v.ThrowIfAny();

        Apply(student, body, f);
        await _db.SaveChangesAsync();

        return await GetAsync(studentId);
    }

    // ---------- POST /api/college/students (9w final body, Q2, Q3, Q4) ----------
    // college.manageStudents, and college.assignAdvisors when an advisor is sent, before the field checks.
    // DateOfBirth and Gender from the National ID, Nationality "Egyptian", EnrollmentDate today,
    // AcademicStatus Continuing, account Active, email built from the name, loginID and temporary password.

    public async Task<StudentCreatedDto> CreateAsync(StudentCreateRequest body)
    {
        var code = _user.RequiredCollegeCode;
        await _permissions.EnsureOnAsync("college.manageStudents");
        if (body.AdvisorStaffID is not null) await _permissions.EnsureOnAsync("college.assignAdvisors");

        var v = new FieldValidator();
        var f = ReadFields(body, v);
        await PersonFieldRules.CheckStudentMobileFreeAsync(_db, v.Errors, f.Mobile, 0);
        await CheckAddOnlyRulesAsync(body, v);
        var nid = NewPersonService.ParseNationalId(body.NationalID, v);
        await CheckDepartmentAndAdvisorAsync(body, code, null, v);
        v.ThrowIfAny();
        await _newPeople.EnsureNationalIdFreeAsync(nid!.NationalID);

        var today = CairoTime.Today;
        var password = NewPersonService.NewTemporaryPassword();
        await using var tx = await _db.Database.BeginTransactionAsync();

        var student = new Student
        {
            NationalID = nid.NationalID, DateOfBirth = nid.DateOfBirth, Gender = nid.Gender,
            Nationality = NewPersonService.Nationality, CollegeCode = code,
            EnrollmentDate = today, AcademicStatus = AcademicStatus.Continuing
        };
        Apply(student, body, f);

        var account = new UserAccount
        {
            LoginID = await _newPeople.NextLoginIdAsync(NewPersonService.StudentPrefix(today.Year), 4),
            Email = await _newPeople.GenerateEmailAsync(f.NameEn!),
            Role = UserRole.Student, Status = EntityStatus.Active, CreatedAt = DateTime.UtcNow
        };
        account.PasswordHash = _hasher.HashPassword(account, password);
        student.UserAccount = account;
        _db.Students.Add(student);
        await _db.SaveChangesAsync();
        await tx.CommitAsync();

        var created = await GetAsync<StudentCreatedDto>(student.PersonID);
        created.TemporaryPassword = password;
        return created;
    }

    // ---------- Field rules shared by POST and PUT ----------

    private record StudentFields(string? NameEn, string? NameAr, string? Mobile, string? GuardianName,
        string? GuardianOccupation, string? GuardianMobile, string? City, string? CertificateType, string? SchoolName);

    private static StudentFields ReadFields(StudentUpdateRequest body, FieldValidator v)
    {
        var f = new StudentFields(
            v.Required(body.NameEn, "nameEn", NameMessage, 150),
            v.Required(body.NameAr, "nameAr", "Enter the Arabic name.", 150),
            v.Required(body.Mobile, "mobile", "Mobile is required.", 20),
            v.Required(body.GuardianName, "guardianName", "Guardian name is required.", 150),
            v.Optional(body.GuardianOccupation, "guardianOccupation", 100),
            v.Required(body.GuardianMobile, "guardianMobile", "Guardian mobile is required.", 20),
            v.Required(body.City, "city", "City is required.", 50),
            v.Required(body.CertificateType, "certificateType", "Certificate type is required.", 50),
            v.Required(body.SchoolName, "schoolName", "School name is required.", 150));
        if (body.Level is null) v.Add("level", "Level is required.");
        if (body.GraduationYear is null) v.Add("graduationYear", "Graduation year is required.");
        else if (body.GraduationYear < 1950 || body.GraduationYear > CairoTime.Today.Year)
            v.Add("graduationYear", "Enter a valid graduation year.");
        if (body.PreviousScore is null) v.Add("previousScore", "Previous score is required.");
        else if (body.PreviousScore < 0 || body.PreviousScore > 100 || decimal.Round(body.PreviousScore.Value, 2) != body.PreviousScore)
            v.Add("previousScore", "The score is a percentage from 0 to 100 with at most two decimals.");
        PersonFieldRules.CheckNameEn(v.Errors, f.NameEn);
        PersonFieldRules.CheckNameAr(v.Errors, f.NameAr);
        PersonFieldRules.CheckMobile(v.Errors, "mobile", f.Mobile);
        PersonFieldRules.CheckCity(v.Errors, f.City);
        return f;
    }

    // Add only (Edit keeps the rules above): secondary school total at least 75%, and the secondary
    // school year fits the level: graduationYear <= start year of the current academic year - level index
    // (Freshman 0, Sophomore 1, Junior 2, Senior 3).
    private async Task CheckAddOnlyRulesAsync(StudentUpdateRequest body, FieldValidator v)
    {
        if (body.PreviousScore is not null && !v.Errors.ContainsKey("previousScore") && body.PreviousScore < 75)
            v.Add("previousScore", "The secondary school total must be at least 75%.");

        if (body.GraduationYear is null || body.Level is null || v.Errors.ContainsKey("graduationYear")) return;
        var academicYear = await _db.AcademicTerms.AsNoTracking().Where(t => t.IsCurrent).Select(t => t.AcademicYear).FirstOrDefaultAsync();
        if (academicYear is null || !int.TryParse(academicYear.Split('/')[0], out var startYear)) return;
        if (body.GraduationYear > startYear - (int)body.Level.Value)
            v.Add("graduationYear", "The secondary school year does not match the student's level.");
    }

    // Department: required from Junior, none in Freshman / Sophomore (rules 9.1), an active department
    // of this college (the stored one is kept even if inactive). Advisor: an active Instructor of this college.
    private async Task CheckDepartmentAndAdvisorAsync(StudentUpdateRequest body, string code, int? currentDepartmentId, FieldValidator v)
    {
        if (body.Level is AcademicLevel.Junior or AcademicLevel.Senior && body.DepartmentID is null)
            v.Add("departmentID", DepartmentMessage);
        else if (body.Level is AcademicLevel.Freshman or AcademicLevel.Sophomore && body.DepartmentID is not null)
            v.Add("departmentID", "Freshman and Sophomore students belong to the General Division and have no department.");
        else if (body.DepartmentID is not null)
        {
            var ok = await _db.Departments.AnyAsync(d => d.DepartmentID == body.DepartmentID && d.CollegeCode == code
                                                         && (d.Status == EntityStatus.Active || d.DepartmentID == currentDepartmentId));
            if (!ok) v.Add("departmentID", "Choose an active department of this college.");
        }

        if (body.AdvisorStaffID is not null)
        {
            var ok = await _db.StaffMembers.AnyAsync(s => s.PersonID == body.AdvisorStaffID && s.Department.CollegeCode == code
                                                          && s.StaffType == StaffType.Instructor && s.Status == EntityStatus.Active);
            if (!ok) v.Add("advisorStaffID", "Choose an active instructor of this college.");
        }
    }

    private static void Apply(Student student, StudentUpdateRequest body, StudentFields f)
    {
        student.NameEn = f.NameEn!;
        student.NameAr = f.NameAr!;
        student.Mobile = f.Mobile!;
        student.DepartmentID = body.DepartmentID;
        student.Level = body.Level!.Value;
        student.AdvisorStaffID = body.AdvisorStaffID;
        student.GuardianName = f.GuardianName!;
        student.GuardianOccupation = f.GuardianOccupation;
        student.GuardianMobile = f.GuardianMobile!;
        student.City = f.City!;
        student.CertificateType = f.CertificateType!;
        student.SchoolName = f.SchoolName!;
        student.GraduationYear = body.GraduationYear!.Value;
        student.PreviousScore = body.PreviousScore!.Value;
    }

    // ---------- POST .../activate and .../deactivate (college.manageStudents) ----------
    // Changes UserAccount.Status only; AcademicStatus does not change (Q5).

    public async Task SetStatusAsync(int studentId, EntityStatus status)
    {
        var code = _user.RequiredCollegeCode;
        var account = await _db.UserAccounts
            .FirstOrDefaultAsync(a => a.PersonID == studentId && _db.Students.Any(s => s.PersonID == studentId && s.CollegeCode == code))
            ?? throw ApiException.NotFound("Student not found.");
        account.Status = status;
        await _db.SaveChangesAsync();
    }
}
