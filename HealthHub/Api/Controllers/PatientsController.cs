using HealthHub.Application.Patients;
using HealthHub.Application.Auth;
using HealthHub.Application.Workflows;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HealthHub.Controller;

[ApiController, Route("api/patients"), Authorize(Policy = PermissionCatalog.PatientsRead)]
public sealed class PatientsController : ControllerBase
{
    private readonly PatientService _patients;
    private readonly WorkflowService _workflows;
    public PatientsController(PatientService patients, WorkflowService workflows) { _patients = patients; _workflows = workflows; }

    [HttpGet]
    public Task<PageDto<PatientDto>> Search([FromQuery] string? search, [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20, [FromQuery] string? sortBy = "name", [FromQuery] bool descending = false,
        CancellationToken ct = default) => _patients.SearchAsync(search, page, pageSize, sortBy, descending, ct);

    [HttpGet("{id:long}")]
    public async Task<ActionResult<PatientDto>> Get(long id, CancellationToken ct)
    {
        var result = await _patients.GetAsync(id, ct);
        return result is null ? NotFound() : Ok(result);
    }

    [HttpGet("{id:long}/medical-record"), Authorize(Policy = PermissionCatalog.PatientHistoryRead)]
    public async Task<IActionResult> MedicalRecord(long id, CancellationToken ct)
    { var actorId = long.Parse(User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)!.Value); var result = await _workflows.MedicalRecordAsync(id, actorId, User.IsInRole("Admin"), ct); return result is null ? NotFound() : Ok(result); }

    [HttpPost, Authorize(Policy = PermissionCatalog.PatientsWrite)]
    public async Task<ActionResult<PatientDto>> Create(PatientInput input, CancellationToken ct)
    {
        var result = await _patients.CreateAsync(input, ct);
        return CreatedAtAction(nameof(Get), new { id = result.Id }, result);
    }

    [HttpPut("{id:long}"), Authorize(Policy = PermissionCatalog.PatientsWrite)]
    public async Task<ActionResult<PatientDto>> Update(long id, PatientInput input, CancellationToken ct)
    {
        var result = await _patients.UpdateAsync(id, input, ct);
        return result is null ? NotFound() : Ok(result);
    }

    [HttpDelete("{id:long}"), Authorize(Policy = PermissionCatalog.PatientsWrite)]
    public async Task<IActionResult> Delete(long id, CancellationToken ct) =>
        await _patients.DeleteAsync(id, ct) ? NoContent() : NotFound();
}
