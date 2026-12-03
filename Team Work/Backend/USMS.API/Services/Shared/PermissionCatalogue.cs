namespace USMS.API.Services.Shared;

// The catalogue order of the 30 permissions (Student 9, Instructor 7, College Admin 14), the same
// order as the seed data; inside a role the groups appear in this order (9u).
// The Permission table has no order column, so the order lives in code.
public static class PermissionCatalogue
{
    public static readonly IReadOnlyList<string> Order = new[]
    {
        "student.viewProfile", "student.editContact", "student.registerCourses", "student.printRegistration",
        "student.viewSchedule", "student.viewAttendance", "student.viewGrades", "student.viewExams",
        "student.downloadTranscript",
        "instructor.editContact", "instructor.recordAttendance", "instructor.editCompletedAttendance",
        "instructor.enterGrades", "instructor.submitGrades", "instructor.viewAdvisees", "instructor.exportRoster",
        "college.manageStudents", "college.manageInstructors", "college.assignAdvisors", "college.manageDepartments",
        "college.manageCourses", "college.editRules", "college.lectureSchedule", "college.registrationPeriod",
        "college.overrideRegistration", "college.exams", "college.approveResults", "college.publishResults",
        "college.correctGrades", "college.viewStatistics",
    };

    // Position in the catalogue; a key that is not listed goes last.
    public static int IndexOf(string key)
    {
        for (var i = 0; i < Order.Count; i++)
            if (Order[i] == key) return i;
        return int.MaxValue;
    }
}
