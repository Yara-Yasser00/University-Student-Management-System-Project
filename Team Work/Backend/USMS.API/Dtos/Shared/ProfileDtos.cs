using System.Text.Json.Serialization;
using USMS.Data.Enums;

namespace USMS.API.Dtos.Shared;

// GET /api/me/profile: one shape per role. The role DTOs derive from this base;
// the controller returns object so each shape is serialized with its own fields.
[JsonDerivedType(typeof(StudentProfileDto))]
[JsonDerivedType(typeof(InstructorProfileDto))]
[JsonDerivedType(typeof(CollegeAdminProfileDto))]
[JsonDerivedType(typeof(UniversityAdminProfileDto))]
public abstract class ProfileDto
{
    // Negative order: the common fields are written first, as in the shapes of 9c, 9i, 9o and 9t.
    [JsonPropertyOrder(-5)] public UserRole Role { get; set; }
    [JsonPropertyOrder(-4)] public string LoginID { get; set; } = null!;
    [JsonPropertyOrder(-3)] public string NameEn { get; set; } = null!;
    [JsonPropertyOrder(-2)] public string NameAr { get; set; } = null!;
    [JsonPropertyOrder(-1)] public string Email { get; set; } = null!;
}

// 9c
public class StudentProfileDto : ProfileDto
{
    public string Gender { get; set; } = null!;
    public string Nationality { get; set; } = null!;
    public DateOnly DateOfBirth { get; set; }
    public string? PlaceOfBirth { get; set; }
    public string NationalIDMasked { get; set; } = null!;
    public string GuardianName { get; set; } = null!;
    public string? GuardianOccupation { get; set; }
    public string GuardianMobile { get; set; } = null!;
    public string City { get; set; } = null!;
    public string? Address { get; set; }
    public string Mobile { get; set; } = null!;
    public string? HomePhone { get; set; }
    public string? EmergencyName { get; set; }
    public string? EmergencyPhone { get; set; }
    public string CertificateType { get; set; } = null!;
    public string SchoolName { get; set; } = null!;
    public short GraduationYear { get; set; }
    public decimal PreviousScore { get; set; }
    public string CollegeCode { get; set; } = null!;
    public string CollegeNameEn { get; set; } = null!;
    public string? DepartmentName { get; set; }
    public AcademicLevel Level { get; set; }
    public AcademicStatus AcademicStatus { get; set; }
    public string? AdvisorName { get; set; }
}

// 9i
public class InstructorProfileDto : ProfileDto
{
    public string Gender { get; set; } = null!;
    public string Nationality { get; set; } = null!;
    public DateOnly DateOfBirth { get; set; }
    public string NationalIDMasked { get; set; } = null!;
    public string Mobile { get; set; } = null!;
    public string? Office { get; set; }
    public string? EmergencyName { get; set; }
    public string? EmergencyPhone { get; set; }
    public string CollegeCode { get; set; } = null!;
    public string CollegeNameEn { get; set; } = null!;
    public string DepartmentName { get; set; } = null!;
    public AcademicRank AcademicRank { get; set; }
    public string? Specialization { get; set; }
    public EntityStatus Status { get; set; }
    public int AdviseeCount { get; set; }
}

// 9o
public class CollegeAdminProfileDto : ProfileDto
{
    public string Gender { get; set; } = null!;
    public string? Nationality { get; set; }
    public string NationalIDMasked { get; set; } = null!;
    public string Mobile { get; set; } = null!;
    public string? EmergencyName { get; set; }
    public string? EmergencyPhone { get; set; }
    public string CollegeCode { get; set; } = null!;
    public string CollegeNameEn { get; set; } = null!;
    public DateOnly? AppointedAt { get; set; }
    public EntityStatus Status { get; set; }
}

// 9t
public class UniversityAdminProfileDto : ProfileDto
{
    public string Gender { get; set; } = null!;
    public string? Nationality { get; set; }
    public string NationalIDMasked { get; set; } = null!;
    public string Mobile { get; set; } = null!;
    public string? EmergencyName { get; set; }
    public string? EmergencyPhone { get; set; }
    public EntityStatus Status { get; set; }
    public DateTime CreatedAt { get; set; }
}

// PUT /api/me/contact body (section 2, 9c, 9i, 9o, 9t). Only the fields of the
// signed-in role are read; the others are ignored.
public class ContactUpdateRequest
{
    public string? Mobile { get; set; }
    public string? Address { get; set; }
    public string? City { get; set; }
    public string? HomePhone { get; set; }
    public string? Office { get; set; }
    public string? EmergencyName { get; set; }
    public string? EmergencyPhone { get; set; }
}
