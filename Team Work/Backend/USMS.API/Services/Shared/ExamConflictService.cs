using Microsoft.EntityFrameworkCore;
using USMS.Data;
using USMS.Data.Enums;

namespace USMS.API.Services.Shared;

public class ExamConflict
{
    public string Type { get; init; } = null!;   // room / level / capacity / head
    public string First { get; init; } = null!;  // course code
    public string? Second { get; init; }         // course code, null for capacity
    public DateOnly Date { get; init; }
    public TimeOnly From { get; init; }
    public TimeOnly To { get; init; }
    public string Message { get; init; } = null!;

    // The exams involved (not sent; used to find the conflicts of one changed exam).
    internal int FirstExamID { get; init; }
    internal int? SecondExamID { get; init; }
}

// One exam as the conflict check sees it.
public class ExamSlot
{
    public int ExamID { get; init; }              // 0 for an exam that is not saved yet
    public string CourseCode { get; init; } = null!;
    public AcademicLevel Level { get; init; }
    public List<int> DepartmentIDs { get; init; } = new();   // empty = general course
    public DateOnly ExamDate { get; init; }
    public TimeOnly StartTime { get; init; }
    public TimeOnly EndTime { get; init; }
    public string RoomCode { get; init; } = null!;
    public short Capacity { get; init; }
    public int Registered { get; init; }
    public int HeadStaffID { get; init; }
    public string HeadName { get; init; } = null!;
}

// Exam conflicts of one college, term and exam type (9s, 9o "ExamConflicts"):
// the same room at overlapping times (room), two exams of the same level at overlapping
// times that a student could have together: one course is general or both share a department (level), registered students above the room capacity (capacity),
// the same committee head for two exams at overlapping times on the same date (head; a saved exam is also checked against the other exam type).
// The messages are the display sentences of the Exams page (9n "Conflicts").
public class ExamConflictService
{
    private readonly UsmsDbContext _db;

    public ExamConflictService(UsmsDbContext db) => _db = db;

    public async Task<List<ExamSlot>> LoadAsync(string collegeCode, int termId, ExamType type)
        => await _db.Exams.AsNoTracking()
            .Where(x => x.ExamType == type && x.Offering.TermID == termId && x.Offering.Course.CollegeCode == collegeCode)
            .Select(x => new ExamSlot
            {
                ExamID = x.ExamID, CourseCode = x.Offering.Course.Code, Level = x.Offering.Course.Level,
                DepartmentIDs = x.Offering.Course.DepartmentCourses.Select(d => d.DepartmentID).ToList(),
                ExamDate = x.ExamDate, StartTime = x.StartTime, EndTime = x.EndTime,
                RoomCode = x.RoomCode, Capacity = x.Room.Capacity, Registered = x.Offering.Enrollments.Count(),
                HeadStaffID = x.HeadStaffID, HeadName = x.HeadStaff.NameEn
            })
            .ToListAsync();

    public async Task<List<ExamConflict>> GetAsync(string collegeCode, int termId, ExamType type)
        => Compute(await LoadAsync(collegeCode, termId, type));

    // Conflicts of one exam (new or changed) against the other exams of the type.
    public async Task<List<ExamConflict>> CheckAsync(string collegeCode, int termId, ExamType type, ExamSlot candidate)
    {
        var exams = (await LoadAsync(collegeCode, termId, type))
            .Where(x => candidate.ExamID == 0 || x.ExamID != candidate.ExamID)
            .Append(candidate)
            .ToList();
        var conflicts = Compute(exams, candidate.ExamID)
            .Where(c => c.FirstExamID == candidate.ExamID || c.SecondExamID == candidate.ExamID)
            .ToList();

        // The head cannot head an exam of the other type at an overlapping time either.
        foreach (var otherType in Enum.GetValues<ExamType>().Where(t => t != type))
            foreach (var other in await LoadAsync(collegeCode, termId, otherType))
                if (Overlaps(candidate, other) && candidate.HeadStaffID == other.HeadStaffID)
                    conflicts.Add(HeadConflict(candidate, other));
        return conflicts;
    }

    private static bool Overlaps(ExamSlot a, ExamSlot b)
        => a.ExamDate == b.ExamDate && a.StartTime < b.EndTime && b.StartTime < a.EndTime;

    private static ExamConflict HeadConflict(ExamSlot x, ExamSlot y) => new()
    {
        Type = "head", First = x.CourseCode, Second = y.CourseCode, Date = x.ExamDate,
        From = x.StartTime > y.StartTime ? x.StartTime : y.StartTime, To = x.EndTime < y.EndTime ? x.EndTime : y.EndTime,
        Message = $"{x.HeadName} already heads {y.CourseCode} at the same time on {DisplayDate(x.ExamDate)}.",
        FirstExamID = x.ExamID, SecondExamID = y.ExamID
    };

    // focusExamId: the exam being saved; its conflicts are told from its side (it is "first").
    // Without it, "first" is the later exam of the pair.
    public static List<ExamConflict> Compute(List<ExamSlot> input, int? focusExamId = null)
    {
        var exams = input.OrderBy(x => x.ExamDate).ThenBy(x => x.StartTime).ThenBy(x => x.CourseCode).ToList();
        var conflicts = new List<ExamConflict>();

        for (var i = 0; i < exams.Count; i++)
        {
            var a = exams[i];
            for (var j = i + 1; j < exams.Count; j++)
            {
                var b = exams[j];
                if (a.ExamDate != b.ExamDate || !(a.StartTime < b.EndTime && b.StartTime < a.EndTime)) continue;
                var from = a.StartTime > b.StartTime ? a.StartTime : b.StartTime;
                var to = a.EndTime < b.EndTime ? a.EndTime : b.EndTime;
                var date = DisplayDate(a.ExamDate);

                // x = "first" (the exam the sentence is about), y = the exam it collides with.
                var (x, y) = focusExamId is not null && a.ExamID == focusExamId ? (a, b) : (b, a);
                if (x.RoomCode == y.RoomCode)
                    conflicts.Add(new ExamConflict
                    {
                        Type = "room", First = x.CourseCode, Second = y.CourseCode, Date = x.ExamDate, From = from, To = to,
                        Message = $"{x.RoomCode} is booked for {y.CourseCode} at the same time on {date}.",
                        FirstExamID = x.ExamID, SecondExamID = y.ExamID
                    });
                if (x.Level == y.Level && AcademicRules.CanShareStudents(x.DepartmentIDs, y.DepartmentIDs))
                    conflicts.Add(new ExamConflict
                    {
                        Type = "level", First = x.CourseCode, Second = y.CourseCode, Date = x.ExamDate, From = from, To = to,
                        Message = $"{x.Level} students have {x.CourseCode} and {y.CourseCode} at the same time on {date}.",
                        FirstExamID = x.ExamID, SecondExamID = y.ExamID
                    });
                if (x.HeadStaffID == y.HeadStaffID)
                    conflicts.Add(HeadConflict(x, y));
            }

            if (a.Registered > a.Capacity)
                conflicts.Add(new ExamConflict
                {
                    Type = "capacity", First = a.CourseCode, Second = null, Date = a.ExamDate, From = a.StartTime, To = a.EndTime,
                    Message = $"{a.CourseCode} has {a.Registered} students but {a.RoomCode} seats {a.Capacity}.",
                    FirstExamID = a.ExamID
                });
        }

        return conflicts;
    }

    // "Sun 18 Oct 2026": short weekday, two-digit day, short month, year.
    public static string DisplayDate(DateOnly date)
        => date.ToString("ddd dd MMM yyyy", System.Globalization.CultureInfo.InvariantCulture);
}
