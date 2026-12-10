using HealthHub.Domain.Entities;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Configuration;

    var host = Host.CreateDefaultBuilder(args)
        .ConfigureAppConfiguration((_, config) =>
            config.AddUserSecrets(typeof(HealthHub.ApplicationDbContext).Assembly, optional: false))
        .ConfigureServices((context, services) =>
        {
            services.AddDbContext<HealthHub.ApplicationDbContext>(options =>
                options.UseNpgsql(context.Configuration.GetConnectionString("DefaultConnection")));
        })
        .Build();

var password = ReadPassword("New password: ");
if (password.Length < 8) throw new Exception("Use at least 8 characters.");

using var scope = host.Services.CreateScope();
var db = scope.ServiceProvider.GetRequiredService<HealthHub.ApplicationDbContext>();
var admin = await db.UserAccounts.SingleOrDefaultAsync(u => u.UserName == "admin");
if (admin is null) throw new Exception("User 'admin' was not found in this database.");

admin.PasswordHash = new PasswordHasher<UserAccount>().HashPassword(admin, password);
await db.SaveChangesAsync();
Console.WriteLine("Password updated for admin.");

static string ReadPassword(string prompt)
{
    Console.Write(prompt);
    var chars = new System.Collections.Generic.List<char>();
    ConsoleKeyInfo key;
    while ((key = Console.ReadKey(true)).Key != ConsoleKey.Enter)
    {
        if (key.Key == ConsoleKey.Backspace && chars.Count > 0) chars.RemoveAt(chars.Count - 1);
        else if (!char.IsControl(key.KeyChar)) chars.Add(key.KeyChar);
    }
    Console.WriteLine();
    return new string(chars.ToArray());
}
