namespace USMS.API.Services.Shared;

// Parent of each permission (docs/Permission parents.md, from permissions.ts of the prototype).
// The Permission table has no column for this link, so it lives in code.
// Every permission not listed here has no parent (requires: null).
public static class PermissionParents
{
    public static readonly IReadOnlyDictionary<string, string> ParentOf = new Dictionary<string, string>
    {
        ["instructor.editCompletedAttendance"] = "instructor.recordAttendance",
        ["instructor.submitGrades"] = "instructor.enterGrades",
        ["college.overrideRegistration"] = "college.registrationPeriod",
        ["college.publishResults"] = "college.approveResults",
    };

    public static string? Requires(string permissionKey)
        => ParentOf.TryGetValue(permissionKey, out var parent) ? parent : null;
}
