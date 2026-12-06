using Microsoft.EntityFrameworkCore;
using USMS.API.Dtos.Shared;
using USMS.API.Infrastructure;
using USMS.Data;
using USMS.Data.Enums;

namespace USMS.API.Services.Shared;

// GET /api/me/profile and PUT /api/me/contact for the four roles
// (9c student, 9i instructor, 9o College Admin, 9t University Admin).
public class ProfileService
{
    private readonly UsmsDbContext _db;
    private readonly ICurrentUser _user;
    private readonly PermissionService _permissions;

    public ProfileService(UsmsDbContext db, ICurrentUser user, PermissionService permissions)
    {
        _db = db;
        _user = user;
        _permissions = permissions;
    }

    public async Task<ProfileDto> GetAsync()
    {
        var id = _user.PersonID;
        return _user.Role switch
        {
            UserRole.Student => await GetStudentAsync(id),
            UserRole.Instructor => await GetInstructorAsync(id),
            UserRole.CollegeAdmin => await GetCollegeAdminAsync(id),
            UserRole.UniversityAdmin => await GetUniversityAdminAsync(id),
            _ => throw ApiException.Forbidden()
        };
    }

    private async Task<ProfileDto> GetStudentAsync(int id)
    {
        // student.viewProfile is locked (always on); checked for completeness.
        await _permissions.EnsureOnAsync("student.viewProfile");

        var s = await _db.Students.AsNoTracking()
            .Where(x => x.PersonID == id)
            .Select(x => new
            {
                x.UserAccount!.LoginID, x.UserAccount.Email,
                x.NameEn, x.NameAr, x.Gender, x.Nationality, x.DateOfBirth, x.PlaceOfBirth, x.NationalID,
                x.GuardianName, x.GuardianOccupation, x.GuardianMobile,
                x.City, x.Address, x.Mobile, x.HomePhone, x.EmergencyName, x.EmergencyPhone,
                x.CertificateType, x.SchoolName, x.GraduationYear, x.PreviousScore,
                x.CollegeCode, CollegeNameEn = x.College.NameEn,
                DepartmentName = x.Department != null ? x.Department.Name : null,
                x.Level, x.AcademicStatus,
                AdvisorName = x.AdvisorStaff != null ? x.AdvisorStaff.NameEn : null
            })
            .FirstOrDefaultAsync() ?? throw ApiException.NotFound("Profile not found.");

        return new StudentProfileDto
        {
            Role = UserRole.Student,
            LoginID = s.LoginID, NameEn = s.NameEn, NameAr = s.NameAr, Email = s.Email,
            Gender = s.Gender, Nationality = s.Nationality, DateOfBirth = s.DateOfBirth, PlaceOfBirth = s.PlaceOfBirth,
            NationalIDMasked = NationalIdMask.Mask(s.NationalID),
            GuardianName = s.GuardianName, GuardianOccupation = s.GuardianOccupation, GuardianMobile = s.GuardianMobile,
            City = s.City, Address = s.Address, Mobile = s.Mobile, HomePhone = s.HomePhone,
            EmergencyName = s.EmergencyName, EmergencyPhone = s.EmergencyPhone,
            CertificateType = s.CertificateType, SchoolName = s.SchoolName,
            GraduationYear = s.GraduationYear, PreviousScore = s.PreviousScore,
            CollegeCode = s.CollegeCode, CollegeNameEn = s.CollegeNameEn, DepartmentName = s.DepartmentName,
            Level = s.Level, AcademicStatus = s.AcademicStatus, AdvisorName = s.AdvisorName
        };
    }

    private async Task<ProfileDto> GetInstructorAsync(int id)
    {
        var s = await _db.StaffMembers.AsNoTracking()
            .Where(x => x.PersonID == id)
            .Select(x => new
            {
                x.UserAccount!.LoginID, x.UserAccount.Email,
                x.NameEn, x.NameAr, x.Gender, x.Nationality, x.DateOfBirth, x.NationalID,
                x.Mobile, x.Office, x.EmergencyName, x.EmergencyPhone,
                x.Department.CollegeCode, CollegeNameEn = x.Department.College.NameEn,
                DepartmentName = x.Department.Name,
                x.AcademicRank, x.Specialization, x.Status,
                AdviseeCount = x.AdvisedStudents.Count()
            })
            .FirstOrDefaultAsync() ?? throw ApiException.NotFound("Profile not found.");

        return new InstructorProfileDto
        {
            Role = UserRole.Instructor,
            LoginID = s.LoginID, NameEn = s.NameEn, NameAr = s.NameAr, Email = s.Email,
            Gender = s.Gender, Nationality = s.Nationality, DateOfBirth = s.DateOfBirth,
            NationalIDMasked = NationalIdMask.Mask(s.NationalID),
            Mobile = s.Mobile, Office = s.Office, EmergencyName = s.EmergencyName, EmergencyPhone = s.EmergencyPhone,
            CollegeCode = s.CollegeCode, CollegeNameEn = s.CollegeNameEn, DepartmentName = s.DepartmentName,
            AcademicRank = s.AcademicRank, Specialization = s.Specialization, Status = s.Status,
            AdviseeCount = s.AdviseeCount
        };
    }

    private async Task<ProfileDto> GetCollegeAdminAsync(int id)
    {
        var a = await _db.CollegeAdmins.AsNoTracking()
            .Where(x => x.PersonID == id)
            .Select(x => new
            {
                x.UserAccount!.LoginID, x.UserAccount.Email, AccountStatus = x.UserAccount.Status,
                x.NameEn, x.NameAr, x.Gender, x.Nationality, x.NationalID,
                x.Mobile, x.EmergencyName, x.EmergencyPhone,
                x.CollegeCode, CollegeNameEn = x.College.NameEn,
                x.AssignedAt, x.IsActive
            })
            .FirstOrDefaultAsync() ?? throw ApiException.NotFound("Profile not found.");

        return new CollegeAdminProfileDto
        {
            Role = UserRole.CollegeAdmin,
            LoginID = a.LoginID, NameEn = a.NameEn, NameAr = a.NameAr, Email = a.Email,
            Gender = a.Gender, Nationality = a.Nationality,
            NationalIDMasked = NationalIdMask.Mask(a.NationalID),
            Mobile = a.Mobile, EmergencyName = a.EmergencyName, EmergencyPhone = a.EmergencyPhone,
            CollegeCode = a.CollegeCode, CollegeNameEn = a.CollegeNameEn,
            AppointedAt = a.AssignedAt,
            // Active only when CollegeAdmin.IsActive and UserAccount.Status are both active (9o).
            Status = a.IsActive && a.AccountStatus == EntityStatus.Active ? EntityStatus.Active : EntityStatus.Inactive
        };
    }

    private async Task<ProfileDto> GetUniversityAdminAsync(int id)
    {
        var a = await _db.UniversityAdmins.AsNoTracking()
            .Where(x => x.PersonID == id)
            .Select(x => new
            {
                x.UserAccount!.LoginID, x.UserAccount.Email, x.UserAccount.Status, x.UserAccount.CreatedAt,
                x.NameEn, x.NameAr, x.Gender, x.Nationality, x.NationalID,
                x.Mobile, x.EmergencyName, x.EmergencyPhone
            })
            .FirstOrDefaultAsync() ?? throw ApiException.NotFound("Profile not found.");

        return new UniversityAdminProfileDto
        {
            Role = UserRole.UniversityAdmin,
            LoginID = a.LoginID, NameEn = a.NameEn, NameAr = a.NameAr, Email = a.Email,
            Gender = a.Gender, Nationality = a.Nationality,
            NationalIDMasked = NationalIdMask.Mask(a.NationalID),
            Mobile = a.Mobile, EmergencyName = a.EmergencyName, EmergencyPhone = a.EmergencyPhone,
            Status = a.Status,
            CreatedAt = a.CreatedAt
        };
    }

    // PUT /api/me/contact. Only the editable Contact fields of the role are saved (section 2).
    // Blank optional fields are stored as NULL. Answers 204; 400 validation_error with fieldErrors.
    public async Task UpdateContactAsync(ContactUpdateRequest body)
    {
        var role = _user.Role;
        if (role == UserRole.Student) await _permissions.EnsureOnAsync("student.editContact");
        if (role == UserRole.Instructor) await _permissions.EnsureOnAsync("instructor.editContact");

        var errors = new Dictionary<string, string>();
        var mobile = Required(body.Mobile, "mobile", "Mobile", 20, errors);
        var emergencyName = Optional(body.EmergencyName, "emergencyName", "Emergency contact name", 150, errors);
        var emergencyPhone = Optional(body.EmergencyPhone, "emergencyPhone", "Emergency phone", 20, errors);

        string? address = null, city = null, homePhone = null, office = null;
        if (role == UserRole.Student)
        {
            address = Optional(body.Address, "address", "Address", 250, errors);
            city = Required(body.City, "city", "City", 50, errors);
            homePhone = Optional(body.HomePhone, "homePhone", "Home phone", 20, errors);
        }
        if (role == UserRole.Instructor)
            office = Optional(body.Office, "office", "Office", 50, errors);

        var id = _user.PersonID;
        PersonFieldRules.CheckMobile(errors, "mobile", mobile);
        PersonFieldRules.CheckMobile(errors, "emergencyPhone", emergencyPhone);
        if (role == UserRole.Student)
        {
            PersonFieldRules.CheckCity(errors, city);
            var current = await _db.People.AsNoTracking().Where(p => p.PersonID == id).Select(p => p.Mobile).FirstOrDefaultAsync();
            if (mobile != current) await PersonFieldRules.CheckStudentMobileFreeAsync(_db, errors, mobile, id);
        }

        if (errors.Count > 0) throw ApiException.Validation(errors);

        var person = await _db.People.FirstOrDefaultAsync(p => p.PersonID == id)
            ?? throw ApiException.NotFound("Profile not found.");

        person.Mobile = mobile!;
        person.EmergencyName = emergencyName;
        person.EmergencyPhone = emergencyPhone;

        if (role == UserRole.Student)
        {
            var student = (USMS.Data.Entities.Student)person;
            student.Address = address;
            student.City = city!;
            student.HomePhone = homePhone;
        }
        if (role == UserRole.Instructor)
        {
            var staff = (USMS.Data.Entities.Staff)person;
            staff.Office = office;
        }

        await _db.SaveChangesAsync();
    }

    private static string? Required(string? value, string field, string label, int maxLength, IDictionary<string, string> errors)
    {
        var v = value?.Trim();
        if (string.IsNullOrEmpty(v))
        {
            errors[field] = $"{label} is required.";
            return null;
        }
        if (v.Length > maxLength) errors[field] = $"{label} must be at most {maxLength} characters.";
        return v;
    }

    private static string? Optional(string? value, string field, string label, int maxLength, IDictionary<string, string> errors)
    {
        var v = value?.Trim();
        if (string.IsNullOrEmpty(v)) return null;
        if (v.Length > maxLength) errors[field] = $"{label} must be at most {maxLength} characters.";
        return v;
    }
}
