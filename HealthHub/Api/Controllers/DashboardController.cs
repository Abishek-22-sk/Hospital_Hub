using HealthHub.Application.Dashboard;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HealthHub.Controller;

[ApiController, Route("api/dashboard"), Authorize(Roles = "Admin,Doctor,Receptionist,Billing")]
public sealed class DashboardController : ControllerBase
{
    private readonly DashboardService _service;
    public DashboardController(DashboardService service) => _service = service;
    [HttpGet] public Task<DashboardDto> Get(CancellationToken ct) => _service.GetAsync(ct);
}
