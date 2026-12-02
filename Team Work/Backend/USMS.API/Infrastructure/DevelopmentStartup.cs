using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using USMS.Data;
using USMS.Data.Entities;

namespace USMS.API.Infrastructure;

// Development startup (agreed):
//   a. Database.Migrate()
//   b. If the Department table is empty, run TestData/test-data.sql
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
