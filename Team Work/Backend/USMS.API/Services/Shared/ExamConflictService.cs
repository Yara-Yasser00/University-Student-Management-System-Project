using Microsoft.EntityFrameworkCore;
using USMS.Data;
using USMS.Data.Enums;

namespace USMS.API.Services.Shared;

public class ExamConflict
{
    public string Type { get; init; } = null!;   // room / level / capacity
    public string First { get; init; } = null!;  // course code
    public string? Second { get; init; }         // course code, null for capacity
    public DateOnly Date { get; init; }
    public TimeOnly From { get; init; }
    public TimeOnly To { get; init; }
    public string Message { get; init; } = null!;
}

// Exam conflicts of one college, term and exam type (9s, 9o "ExamConflicts"):
// the same room at overlapping times (room), two exams of the same level at overlapping
// times (level), registered students above the room capacity (capacity).
// The messages are the display sentences of the Exams page (9n "Conflicts").
public class ExamConflictService
{
    private readonly UsmsDbContext _db;

    public ExamConflictService(UsmsDbContext db) => _db = db;

    public async Task<List<ExamConflict>> GetAsync(string collegeCode, int termId, ExamType type)
    {
        var exams = await _db.Exams.AsNoTracking()
            .Where(x => x.ExamType == type && x.Offering.TermID == termId && x.Offering.Course.CollegeCode == collegeCode)
            .Select(x => new
            {
                x.ExamID, x.Offering.Course.Code, x.Offering.Course.Level, x.ExamDate, x.StartTime, x.EndTime,
                x.RoomCode, x.Room.Capacity, Registered = x.Offering.Enrollments.Count()
            })
            .OrderBy(x => x.ExamDate).ThenBy(x => x.StartTime).ThenBy(x => x.Code)
            .ToListAsync();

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

                // first = the later exam (b), second = the exam it collides with (a).
                if (a.RoomCode == b.RoomCode)
                    conflicts.Add(new ExamConflict
                    {
                        Type = "room", First = b.Code, Second = a.Code, Date = a.ExamDate, From = from, To = to,
                        Message = $"{b.RoomCode} is booked for {a.Code} at the same time on {date}."
                    });
                if (a.Level == b.Level)
                    conflicts.Add(new ExamConflict
                    {
                        Type = "level", First = b.Code, Second = a.Code, Date = a.ExamDate, From = from, To = to,
                        Message = $"{b.Level} students have {b.Code} and {a.Code} at the same time on {date}."
                    });
            }

            if (a.Registered > a.Capacity)
                conflicts.Add(new ExamConflict
                {
                    Type = "capacity", First = a.Code, Second = null, Date = a.ExamDate, From = a.StartTime, To = a.EndTime,
                    Message = $"{a.Code} has {a.Registered} students but {a.RoomCode} seats {a.Capacity}."
                });
        }

        return conflicts;
    }

    // "Sun 18 Oct 2026": short weekday, two-digit day, short month, year.
    public static string DisplayDate(DateOnly date)
        => date.ToString("ddd dd MMM yyyy", System.Globalization.CultureInfo.InvariantCulture);
}
