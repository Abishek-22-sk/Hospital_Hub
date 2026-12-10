using HealthHub.Application.Patients;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HealthHub.Controller;

[ApiController, Route("api/patients"), Authorize(Roles = "Admin,Doctor,Receptionist")]
public sealed class PatientsController : ControllerBase
{
    private readonly PatientService _patients;
    public PatientsController(PatientService patients) => _patients = patients;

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

    [HttpPost]
    public async Task<ActionResult<PatientDto>> Create(PatientInput input, CancellationToken ct)
    {
        var result = await _patients.CreateAsync(input, ct);
        return CreatedAtAction(nameof(Get), new { id = result.Id }, result);
    }

    [HttpPut("{id:long}")]
    public async Task<ActionResult<PatientDto>> Update(long id, PatientInput input, CancellationToken ct)
    {
        var result = await _patients.UpdateAsync(id, input, ct);
        return result is null ? NotFound() : Ok(result);
    }

    [HttpDelete("{id:long}"), Authorize(Roles = "Admin,Receptionist")]
    public async Task<IActionResult> Delete(long id, CancellationToken ct) =>
        await _patients.DeleteAsync(id, ct) ? NoContent() : NotFound();
}
