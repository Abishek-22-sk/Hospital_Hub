using HealthHub.Application.Dashboard;
using HealthHub.Application.Auth;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HealthHub.Controller;

[ApiController, Route("api/dashboard"), Authorize(Policy = PermissionCatalog.DashboardRead)]
public sealed class DashboardController : ControllerBase
{
    private readonly DashboardService _service;
    public DashboardController(DashboardService service) => _service = service;
    [HttpGet] public Task<DashboardDto> Get(CancellationToken ct) => _service.GetAsync(ct);
}
