using HealthHub.Application.Consultations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HealthHub.Controller;

[ApiController, Route("api/consultations"), Authorize(Roles = "Admin,Doctor")]
public sealed class ConsultationsController : ControllerBase
{
    private readonly ConsultationService _service;
    public ConsultationsController(ConsultationService service) => _service = service;
    [HttpPost]
    public async Task<ActionResult<ConsultationDto>> Save(ConsultationInput input, CancellationToken ct)
    { var (item, error) = await _service.SaveAsync(input, ct); return error is null ? Ok(item) : BadRequest(new ProblemDetails { Title = error, Status = 400 }); }
    [HttpGet("patient/{patientId:long}/history"), Authorize(Roles = "Admin,Doctor,Receptionist")]
    public Task<IReadOnlyCollection<ConsultationDto>> History(long patientId, CancellationToken ct) => _service.HistoryAsync(patientId, ct);
}
