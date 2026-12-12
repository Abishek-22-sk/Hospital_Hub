using HealthHub.Application.Users;
using HealthHub.Application.Auth;
using HealthHub.Domain.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace HealthHub.Controller;

[ApiController, Route("api/users"), Authorize(Policy = PermissionCatalog.StaffAdmin)]
public sealed class UsersController : ControllerBase
{
    private readonly UserService _service;
    public UsersController(UserService service) => _service = service;
    [HttpGet("roles/permissions")]
    public async Task<IActionResult> RolePermissions([FromServices] ApplicationDbContext db, CancellationToken ct)
    {
        var roles = await db.Roles.AsNoTracking().OrderBy(x => x.Name).Select(x => new { x.Name, Permissions = db.RolePermissions.Where(p => p.RoleId == x.Id).Select(p => p.Permission).ToArray() }).ToArrayAsync(ct);
        return Ok(new { roles, availablePermissions = PermissionCatalog.All });
    }
    [HttpPut("roles/{roleName}/permissions")]
    public async Task<IActionResult> SaveRolePermissions(string roleName, [FromBody] string[] permissions, [FromServices] ApplicationDbContext db, CancellationToken ct)
    {
        if (permissions.Except(PermissionCatalog.All).Any()) return BadRequest(new ProblemDetails { Title = "One or more permissions are not recognized.", Status = 400 });
        var role = await db.Roles.SingleOrDefaultAsync(x => x.Name == roleName, ct);
        if (role is null) return NotFound();
        db.RolePermissions.RemoveRange(await db.RolePermissions.Where(x => x.RoleId == role.Id).ToArrayAsync(ct));
        db.RolePermissions.AddRange(permissions.Distinct().Select(permission => new RolePermission { RoleId = role.Id, Permission = permission }));
        db.AuditLogs.Add(new AuditLog { Actor = User.Identity?.Name ?? "system", Action = "PermissionsUpdated", EntityName = "Role", EntityId = role.Id,
            ChangedFieldsJson = System.Text.Json.JsonSerializer.Serialize(permissions.Distinct()), ChangedAt = DateTime.UtcNow });
        await db.SaveChangesAsync(ct); return NoContent();
    }
    [HttpGet]
    public async Task<ActionResult<object>> List([FromQuery] int page = 1, [FromQuery] int pageSize = 20, CancellationToken ct = default)
    { var result = await _service.ListAsync(page, pageSize, ct); return Ok(new { result.Items, result.Total, Page = page, PageSize = pageSize }); }
    [HttpPost]
    public async Task<ActionResult<UserDto>> Create(CreateUserInput input, CancellationToken ct)
    { var (user, error) = await _service.CreateAsync(input, ct); return error is null ? Created("/api/users", user) : Conflict(new ProblemDetails { Title = error, Status = 409 }); }
    [HttpPost("{id:long}/disable")]
    public async Task<IActionResult> Disable(long id, CancellationToken ct) => await _service.DisableAsync(id, ct) ? NoContent() : NotFound();
    [HttpPut("{id:long}/role")]
    public async Task<IActionResult> AssignRole(long id, [FromBody] string role, CancellationToken ct)
    { var (success, error) = await _service.AssignRoleAsync(id, role, ct); return success ? NoContent() : error == "User was not found." ? NotFound() : BadRequest(new ProblemDetails { Title = error, Status = 400 }); }
}
