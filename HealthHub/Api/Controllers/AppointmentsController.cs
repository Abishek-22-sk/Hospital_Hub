using HealthHub.Application.Appointments;
using HealthHub.Domain.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HealthHub.Controller;

[ApiController, Route("api/appointments"), Authorize(Roles = "Admin,Doctor,Receptionist")]
public sealed class AppointmentsController : ControllerBase
{
    private readonly AppointmentService _service;
    public AppointmentsController(AppointmentService service) => _service = service;
    [HttpGet]
    public async Task<ActionResult<object>> List([FromQuery] DateTimeOffset? from, [FromQuery] DateTimeOffset? to,
        [FromQuery] int page = 1, [FromQuery] int pageSize = 20, CancellationToken ct = default)
    { var result = await _service.ListAsync(from, to, page, pageSize, ct); return Ok(new { result.Items, result.Total, Page = page, PageSize = pageSize }); }
    [HttpGet("{id:long}")]
    public async Task<ActionResult<AppointmentDto>> Get(long id, CancellationToken ct)
    { var result = await _service.GetAsync(id, ct); return result is null ? NotFound() : Ok(result); }
    [HttpPost]
    public async Task<ActionResult<AppointmentDto>> Create(AppointmentInput input, CancellationToken ct)
    { var (item, error) = await _service.CreateAsync(input, ct); if (error is not null) return error.Contains("already has") ? Conflict(new ProblemDetails { Title = error, Status = 409 }) : BadRequest(new ProblemDetails { Title = error, Status = 400 }); return CreatedAtAction(nameof(Get), new { id = item!.Id }, item); }
    [HttpPut("{id:long}")]
    public async Task<ActionResult<AppointmentDto>> Reschedule(long id, AppointmentInput input, CancellationToken ct)
    { var (item, error) = await _service.RescheduleAsync(id, input, ct); if (error is not null) return error.Contains("already has") ? Conflict(new ProblemDetails { Title = error, Status = 409 }) : BadRequest(new ProblemDetails { Title = error, Status = error.Contains("not found") ? 404 : 400 }); return Ok(item); }
    [HttpPost("{id:long}/check-in"), Authorize(Roles = "Admin,Receptionist")]
    public Task<ActionResult<AppointmentDto>> CheckIn(long id, CancellationToken ct) => ChangeStatus(id, AppointmentStatus.CheckedIn, ct);
    [HttpPost("{id:long}/complete"), Authorize(Roles = "Admin,Doctor")]
    public Task<ActionResult<AppointmentDto>> Complete(long id, CancellationToken ct) => ChangeStatus(id, AppointmentStatus.Completed, ct);
    [HttpPost("{id:long}/cancel")]
    public Task<ActionResult<AppointmentDto>> Cancel(long id, CancellationToken ct) => ChangeStatus(id, AppointmentStatus.Cancelled, ct);
    [HttpPost("{id:long}/no-show"), Authorize(Roles = "Admin,Receptionist")]
    public Task<ActionResult<AppointmentDto>> NoShow(long id, CancellationToken ct) => ChangeStatus(id, AppointmentStatus.NoShow, ct);
    private async Task<ActionResult<AppointmentDto>> ChangeStatus(long id, AppointmentStatus status, CancellationToken ct)
    { var (item, error) = await _service.SetStatusAsync(id, status, ct); return error is null ? Ok(item) : BadRequest(new ProblemDetails { Title = error, Status = error.Contains("not found") ? 404 : 400 }); }
}
