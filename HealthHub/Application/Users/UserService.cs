using HealthHub.Domain.Entities;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace HealthHub.Application.Users;

public sealed class UserService
{
    private readonly ApplicationDbContext _db;
    private readonly PasswordHasher<UserAccount> _hasher = new();
    public UserService(ApplicationDbContext db) => _db = db;

    public async Task<(IReadOnlyCollection<UserDto> Items, int Total)> ListAsync(int page, int pageSize, CancellationToken ct)
    {
        page = Math.Max(1, page); pageSize = Math.Clamp(pageSize, 1, 100);
        var rows = await _db.UserAccounts.AsNoTracking().Include(x => x.UserRoles).ThenInclude(x => x.Role)
            .OrderBy(x => x.UserName).Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);
        var total = await _db.UserAccounts.CountAsync(ct);
        return (rows.Select(ToDto).ToArray(), total);
    }

    public async Task<(UserDto? User, string? Error)> CreateAsync(CreateUserInput input, CancellationToken ct)
    {
        var role = await _db.Roles.SingleOrDefaultAsync(x => x.Name == input.Role, ct);
        if (role is null) return (null, "Role is not valid.");
        if (await _db.UserAccounts.AnyAsync(x => x.UserName == input.UserName || x.Email == input.Email, ct)) return (null, "Username or email is already in use.");
        var user = new UserAccount { UserName = input.UserName.Trim(), Email = input.Email.Trim(), IsActive = true };
        user.PasswordHash = _hasher.HashPassword(user, input.Password);
        user.UserRoles.Add(new UserRole { Role = role, User = user });
        _db.UserSettings.Add(new UserSettings { User = user, SettingsJson = """{"theme":"system","accent":"Teal","fontSize":"M","density":"comfortable","sidebarCollapsed":false,"dateFormat":"dd/MM/yyyy","timeFormat":"12h","currency":"INR","language":"en","hospital":{"name":"Hospital Hub","logo":"","address":"","phone":"","invoiceHeader":"","invoiceFooter":""}}""" });
        _db.UserAccounts.Add(user);
        await _db.SaveChangesAsync(ct);
        return (ToDto(user), null);
    }

    public async Task<bool> DisableAsync(long id, CancellationToken ct)
    {
        var user = await _db.UserAccounts.SingleOrDefaultAsync(x => x.Id == id, ct);
        if (user is null) return false;
        user.IsActive = false; user.RefreshToken = null; user.RefreshTokenExpiresAt = null;
        await _db.SaveChangesAsync(ct); return true;
    }

    public async Task<(bool Success, string? Error)> AssignRoleAsync(long id, string roleName, CancellationToken ct)
    {
        var user = await _db.UserAccounts.Include(x => x.UserRoles).SingleOrDefaultAsync(x => x.Id == id, ct);
        if (user is null) return (false, "User was not found.");
        var role = await _db.Roles.SingleOrDefaultAsync(x => x.Name == roleName, ct);
        if (role is null) return (false, "Role is not valid.");
        user.UserRoles.Clear(); user.UserRoles.Add(new UserRole { UserId = user.Id, RoleId = role.Id });
        await _db.SaveChangesAsync(ct); return (true, null);
    }

    private static UserDto ToDto(UserAccount user) => new(user.Id, user.UserName, user.Email, user.IsActive,
        user.UserRoles.Select(x => x.Role.Name).ToArray());
}
