using Microsoft.EntityFrameworkCore;
using USMS.API.Infrastructure;
using USMS.Data;
using USMS.Data.Entities;
using USMS.Data.Enums;

namespace USMS.API.Services.Shared;

// Creates the class sessions of an offering (section 8 point 4, rules 9.3 note 2, rules 14 "Class sessions"):
// - one session per week for the lecture (GroupID NULL) and one per week for each group,
//   on the meeting day, from the term StartDate to the term EndDate;
// - SessionNumber starts at 1 for the lecture and again at 1 for each group;
// - a series that already has sessions is updated in the future only: future sessions without
//   attendance on a date that is no longer a meeting date are removed, missing future dates are
//   added, and the future sessions are numbered again in date order after the kept sessions.
//   A session that has attendance is never changed or removed.
public class ClassSessionGenerator
{
    private readonly UsmsDbContext _db;

    public ClassSessionGenerator(UsmsDbContext db) => _db = db;

    // Returns the number of sessions created.
    // onlyEmptySeries: touch only a lecture or group that has no session yet.
    public async Task<int> GenerateAsync(int offeringId, bool onlyEmptySeries = false)
    {
        var offering = await _db.CourseOfferings
            .Include(o => o.Term)
            .Include(o => o.ClassGroups)
            .FirstAsync(o => o.OfferingID == offeringId);

        var created = await GenerateSeriesAsync(offering, null, offering.LectureDay, offering.Term, onlyEmptySeries);
        foreach (var group in offering.ClassGroups)
            created += await GenerateSeriesAsync(offering, group.GroupID, group.Day, offering.Term, onlyEmptySeries);

        return created;
    }

    private async Task<int> GenerateSeriesAsync(CourseOffering offering, int? groupId, WeekDay day,
        AcademicTerm term, bool onlyEmptySeries)
    {
        var expected = MeetingDates(term.StartDate, term.EndDate, day);

        var existing = await _db.ClassSessions
            .Where(s => s.OfferingID == offering.OfferingID && s.GroupID == groupId)
            .Select(s => new { Session = s, HasAttendance = s.Attendances.Any() })
            .ToListAsync();

        // First generation: every date of the term, numbered from 1.
        if (existing.Count == 0)
        {
            byte number = 1;
            foreach (var date in expected)
                _db.ClassSessions.Add(new ClassSession
                {
                    OfferingID = offering.OfferingID, GroupID = groupId, SessionNumber = number++, SessionDate = date
                });
            await _db.SaveChangesAsync();
            return expected.Count;
        }

        if (onlyEmptySeries) return 0;

        // Update: only future sessions without attendance change.
        var today = CairoTime.Today;
        var expectedSet = expected.ToHashSet();
        bool IsFixed(ClassSession s, bool hasAttendance) => s.SessionDate <= today || hasAttendance;

        var removable = existing
            .Where(e => !IsFixed(e.Session, e.HasAttendance) && !expectedSet.Contains(e.Session.SessionDate))
            .Select(e => e.Session)
            .ToList();
        _db.ClassSessions.RemoveRange(removable);

        var kept = existing.Where(e => !removable.Contains(e.Session)).ToList();
        var keptDates = kept.Select(e => e.Session.SessionDate).ToHashSet();
        var added = expected
            .Where(d => d > today && !keptDates.Contains(d))
            .Select(d => new ClassSession { OfferingID = offering.OfferingID, GroupID = groupId, SessionDate = d })
            .ToList();

        // Future sessions without attendance are numbered again after the fixed ones.
        var fixedSessions = kept.Where(e => IsFixed(e.Session, e.HasAttendance)).Select(e => e.Session).ToList();
        var renumbered = kept.Where(e => !IsFixed(e.Session, e.HasAttendance)).Select(e => e.Session)
            .Concat(added)
            .OrderBy(s => s.SessionDate)
            .ToList();

        // Two steps so the unique index (OfferingID, GroupID, SessionNumber) never sees a duplicate.
        byte temp = 200;
        foreach (var s in renumbered.Where(s => s.SessionID != 0)) s.SessionNumber = temp++;
        await _db.SaveChangesAsync();

        byte next = (byte)(fixedSessions.Count == 0 ? 1 : fixedSessions.Max(s => s.SessionNumber) + 1);
        foreach (var s in renumbered) s.SessionNumber = next++;
        _db.ClassSessions.AddRange(added);
        await _db.SaveChangesAsync();

        return added.Count;
    }

    private static List<DateOnly> MeetingDates(DateOnly start, DateOnly end, WeekDay day)
    {
        var dates = new List<DateOnly>();
        for (var d = start; d <= end; d = d.AddDays(1))
            if (AcademicRules.ToWeekDay(d.DayOfWeek) == day)
                dates.Add(d);
        return dates;
    }
}
