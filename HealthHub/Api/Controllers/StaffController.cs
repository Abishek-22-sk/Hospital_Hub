using HealthHub.Application.Staff;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace HealthHub.Controller;

[ApiController, Route("api/departments"), Authorize]
public sealed class DepartmentsController : ControllerBase
{
    private readonly StaffService _service;
    public DepartmentsController(StaffService service) => _service = service;
    [HttpGet, AllowAnonymous] public Task<IReadOnlyCollection<DepartmentDto>> List(CancellationToken ct) => _service.DepartmentsAsync(ct);
    [HttpPost, Authorize(Roles = "Admin")] public async Task<ActionResult<DepartmentDto>> Create(DepartmentInput input, CancellationToken ct)
    { try { var result = await _service.CreateDepartmentAsync(input, ct); return Created("/api/departments", result); } catch (DbUpdateException) { return Conflict(new ProblemDetails { Title = "Department name already exists", Status = 409 }); } }
    [HttpPut("{id:long}"), Authorize(Roles = "Admin")] public async Task<ActionResult<DepartmentDto>> Update(long id, DepartmentInput input, CancellationToken ct)
    { try { var result = await _service.UpdateDepartmentAsync(id, input, ct); return result is null ? NotFound() : Ok(result); } catch (DbUpdateException) { return Conflict(new ProblemDetails { Title = "Department name already exists", Status = 409 }); } }
    [HttpDelete("{id:long}"), Authorize(Roles = "Admin")] public async Task<IActionResult> Delete(long id, CancellationToken ct) => await _service.DeleteDepartmentAsync(id, ct) ? NoContent() : NotFound();
}

[ApiController, Route("api/doctors"), Authorize]
public sealed class DoctorsController : ControllerBase
{
    private readonly StaffService _service;
    public DoctorsController(StaffService service) => _service = service;
    [HttpGet] public Task<StaffPageDto<DoctorDto>> List([FromQuery] string? search, [FromQuery] int page = 1, [FromQuery] int pageSize = 20,
        [FromQuery] string? sortBy = "name", [FromQuery] bool descending = false, CancellationToken ct = default) => _service.DoctorsAsync(search, page, pageSize, sortBy, descending, ct);
    [HttpGet("{id:long}")] public async Task<ActionResult<DoctorDto>> Get(long id, CancellationToken ct) { var result = await _service.GetDoctorAsync(id, ct); return result is null ? NotFound() : Ok(result); }
    [HttpPost, Authorize(Roles = "Admin")] public async Task<ActionResult<DoctorDto>> Create(DoctorInput input, CancellationToken ct)
    { var result = await _service.SaveDoctorAsync(null, input, ct); return result is null ? BadRequest(new ProblemDetails { Title = "Department does not exist", Status = 400 }) : CreatedAtAction(nameof(Get), new { id = result.Id }, result); }
    [HttpPut("{id:long}"), Authorize(Roles = "Admin")] public async Task<ActionResult<DoctorDto>> Update(long id, DoctorInput input, CancellationToken ct)
    { var result = await _service.SaveDoctorAsync(id, input, ct); return result is null ? NotFound(new ProblemDetails { Title = "Doctor or department was not found", Status = 404 }) : Ok(result); }
    [HttpDelete("{id:long}"), Authorize(Roles = "Admin")] public async Task<IActionResult> Delete(long id, CancellationToken ct) => await _service.DeleteDoctorAsync(id, ct) ? NoContent() : NotFound();
}
