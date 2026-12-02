using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using USMS.Data;
using USMS.API.Services.Shared;
using USMS.Data.Entities;
using USMS.Data.Enums;

namespace USMS.API.Infrastructure;

// Development startup:
//   a. Database.Migrate()
//   b. If the Department table is empty, run TestData/test-data.sql
//   then: class sessions for the current term (lectures and groups with no session yet)
//   c. Hash DevSeed:TestPassword into every account whose PasswordHash is the placeholder
public static class DevelopmentStartup
{
    private const string PlaceholderHash = "TEST-ONLY-NOT-A-REAL-HASH";

    public static async Task RunAsync(WebApplication app)
    {
        using var scope = app.Services.CreateScope();
        var services = scope.ServiceProvider;
        var db = services.GetRequiredService<UsmsDbContext>();
        var config = services.GetRequiredService<IConfiguration>();
        var env = services.GetRequiredService<IWebHostEnvironment>();
        var logger = services.GetRequiredService<ILoggerFactory>().CreateLogger("DevelopmentStartup");

        // a. Create or update the database.
        await db.Database.MigrateAsync();
        logger.LogInformation("Database migrated.");

        // b. Test data, only on an empty database.
        if (!await db.Departments.AnyAsync())
        {
            var relative = config["DevSeed:TestDataScript"] ?? "../TestData/test-data.sql";
            var path = Path.GetFullPath(Path.Combine(env.ContentRootPath, relative));
            if (!File.Exists(path))
                throw new FileNotFoundException("Test data script not found (DevSeed:TestDataScript).", path);

            var sql = await File.ReadAllTextAsync(path);
            await db.Database.ExecuteSqlRawAsync(sql);
            logger.LogInformation("Test data inserted from {Path}.", path);
        }

        // Class sessions of the current term, for the offerings whose level schedule is visible
        // (Published or UnpublishedChanges). Only a lecture or group with no session yet is filled,
        // so the sessions of the test data (and their attendance) are kept as they are.
        var term = await db.AcademicTerms.AsNoTracking().FirstOrDefaultAsync(t => t.IsCurrent);
        if (term is not null)
        {
            var visible = new[] { PublicationStatus.Published, PublicationStatus.UnpublishedChanges };
            var offeringIds = await db.CourseOfferings.AsNoTracking()
                .Where(o => o.TermID == term.TermID
                            && db.SchedulePublications.Any(p => p.CollegeCode == o.Course.CollegeCode
                                                                && p.TermID == term.TermID
                                                                && p.Level == o.Course.Level
                                                                && visible.Contains(p.Status)))
                .Select(o => o.OfferingID)
                .ToListAsync();

            var generator = services.GetRequiredService<ClassSessionGenerator>();
            var created = 0;
            foreach (var id in offeringIds)
                created += await generator.GenerateAsync(id, onlyEmptySeries: true);
            if (created > 0)
                logger.LogInformation("Class sessions created: {Count}.", created);
        }

        // c. Test passwords.
        var testPassword = config["DevSeed:TestPassword"];
        if (string.IsNullOrEmpty(testPassword))
        {
            logger.LogWarning("DevSeed:TestPassword is not set; test accounts keep the placeholder hash.");
            return;
        }

        var hasher = services.GetRequiredService<IPasswordHasher<UserAccount>>();
        var accounts = await db.UserAccounts.Where(a => a.PasswordHash == PlaceholderHash).ToListAsync();
        foreach (var account in accounts)
            account.PasswordHash = hasher.HashPassword(account, testPassword);

        if (accounts.Count > 0)
        {
            await db.SaveChangesAsync();
            logger.LogInformation("Test password set for {Count} accounts.", accounts.Count);
        }
    }
}
