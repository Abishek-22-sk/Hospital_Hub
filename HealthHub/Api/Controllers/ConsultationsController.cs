using HealthHub.Application.Consultations;
using HealthHub.Application.Auth;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace HealthHub.Controller;

[ApiController, Route("api/consultations"), Authorize(Policy = PermissionCatalog.ConsultationsRead)]
public sealed class ConsultationsController : ControllerBase
{
    private readonly ConsultationService _service;
    public ConsultationsController(ConsultationService service) => _service = service;
    [HttpPost, Authorize(Policy = PermissionCatalog.ConsultationsWrite)]
    public async Task<ActionResult<ConsultationDto>> Save(ConsultationInput input, CancellationToken ct)
    { var (item, error) = await _service.SaveAsync(input, long.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!), User.IsInRole("Admin"), ct); return error is null ? Ok(item) : BadRequest(new ProblemDetails { Title = error, Status = 400 }); }
    [HttpGet("patient/{patientId:long}/history"), Authorize(Roles = "Admin,Doctor,Receptionist")]
    public Task<IReadOnlyCollection<ConsultationDto>> History(long patientId, CancellationToken ct) => _service.HistoryAsync(patientId, ct);
}
