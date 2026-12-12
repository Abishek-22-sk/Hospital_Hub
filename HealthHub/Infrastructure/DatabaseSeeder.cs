using HealthHub.Domain.Entities;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using HealthHub.Application.Auth;

namespace HealthHub.Infrastructure;

public static class DatabaseSeeder
{
    public static async Task SeedAsync(IServiceProvider services)
    {
        var db = services.GetRequiredService<ApplicationDbContext>();
        var configuration = services.GetRequiredService<IConfiguration>();
        var logger = services.GetRequiredService<ILoggerFactory>().CreateLogger("DatabaseSeeder");

        var roleNames = PermissionCatalog.Defaults.Keys.ToArray();
        foreach (var roleName in roleNames)
        {
            if (!await db.Roles.AnyAsync(role => role.Name == roleName))
                db.Roles.Add(new Role { Name = roleName });
        }
        await db.SaveChangesAsync();

        foreach (var (roleName, permissions) in PermissionCatalog.Defaults)
        {
            var role = await db.Roles.SingleAsync(item => item.Name == roleName);
            var existing = await db.RolePermissions.Where(item => item.RoleId == role.Id).Select(item => item.Permission).ToListAsync();
            db.RolePermissions.AddRange(permissions.Except(existing).Select(permission => new RolePermission { RoleId = role.Id, Permission = permission }));
        }
        await db.SaveChangesAsync();

        var username = configuration["Admin:UserName"] ?? "admin";
        var password = configuration["Admin:Password"];
        if (string.IsNullOrWhiteSpace(password))
        {
            logger.LogWarning("Admin account was not seeded. Set Admin:Password using .NET user-secrets or an environment variable.");
        }
        else if (!await db.UserAccounts.AnyAsync(user => user.UserName == username))
        {
            var admin = new UserAccount { UserName = username, Email = configuration["Admin:Email"] ?? "admin@hospitalhub.local" };
            admin.PasswordHash = new PasswordHasher<UserAccount>().HashPassword(admin, password);
            db.UserAccounts.Add(admin);
            await db.SaveChangesAsync();
            db.UserRoles.Add(new UserRole { UserId = admin.Id, RoleId = await db.Roles.Where(role => role.Name == "Admin").Select(role => role.Id).SingleAsync() });
            await db.SaveChangesAsync();
        }

        if (!await db.Departments.AnyAsync())
        {
            db.Departments.AddRange(
                new Department { Name = "General Medicine" },
                new Department { Name = "Pediatrics" },
                new Department { Name = "Cardiology" });
            await db.SaveChangesAsync();
        }

        var settingsUserIds = await db.UserSettings.Select(settings => settings.UserId).ToListAsync();
        var missingSettings = await db.UserAccounts.Where(user => !settingsUserIds.Contains(user.Id)).Select(user => user.Id).ToListAsync();
        db.UserSettings.AddRange(missingSettings.Select(userId => new UserSettings { UserId = userId, SettingsJson = DefaultSettings }));
        if (missingSettings.Count > 0) await db.SaveChangesAsync();
    }

    private const string DefaultSettings = """{"theme":"system","accent":"Teal","fontSize":"M","density":"comfortable","sidebarCollapsed":false,"dateFormat":"dd/MM/yyyy","timeFormat":"12h","currency":"INR","language":"en","hospital":{"name":"Hospital Hub","logo":"","address":"","phone":"","invoiceHeader":"","invoiceFooter":""}}""";
}
