using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using HealthHub.Application.Auth;

namespace HealthHub.Controller;

[ApiController, Route("api/audit-log"), Authorize(Policy = PermissionCatalog.AuditRead)]
public sealed class AuditLogController : ControllerBase
{
    private readonly ApplicationDbContext _db;
    public AuditLogController(ApplicationDbContext db) => _db = db;
    [HttpGet]
    public async Task<IActionResult> List([FromQuery] int page = 1, [FromQuery] int pageSize = 50, CancellationToken ct = default)
    {
        page = Math.Max(1, page); pageSize = Math.Clamp(pageSize, 1, 100);
        var rows = await _db.AuditLogs.AsNoTracking().OrderByDescending(row => row.ChangedAt).Skip((page - 1) * pageSize).Take(pageSize).ToArrayAsync(ct);
        var total = await _db.AuditLogs.CountAsync(ct);
        return Ok(new { Items = rows, Total = total, Page = page, PageSize = pageSize });
    }
}
