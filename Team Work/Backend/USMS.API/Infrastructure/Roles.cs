using USMS.Data.Enums;

namespace USMS.API.Infrastructure;

// Role names as they appear in the "role" claim (the UserRole enum values).
// Use with [Authorize(Roles = Roles.Student)]. A wrong role answers 403 forbidden.
public static class Roles
{
    public const string Student = nameof(UserRole.Student);
    public const string Instructor = nameof(UserRole.Instructor);
    public const string CollegeAdmin = nameof(UserRole.CollegeAdmin);
    public const string UniversityAdmin = nameof(UserRole.UniversityAdmin);
}

// Claim names in the JWT (agreed: personID, loginID, role, collegeCode).
public static class ClaimNames
{
    public const string PersonId = "personID";
    public const string LoginId = "loginID";
    public const string Role = "role";
    public const string CollegeCode = "collegeCode";
}
