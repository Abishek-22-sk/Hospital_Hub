using System.Security.Claims;
using HealthHub.Application.Auth;
using HealthHub.Application.Workflows;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace HealthHub.Api.Controllers;

[ApiController, Route("api/nursing"), Authorize(Policy = PermissionCatalog.VitalsWrite)]
public sealed class NursingController : ControllerBase
{
    private readonly WorkflowService _workflows;
    public NursingController(WorkflowService workflows) => _workflows = workflows;
    [HttpGet("appointments")]
    public Task<IReadOnlyCollection<HealthHub.Application.Appointments.AppointmentDto>> Appointments(CancellationToken ct) =>
        _workflows.NursingAppointmentsAsync(ActorId(), User.IsInRole("Admin"), ct);
    [HttpPost("vitals")]
    public async Task<IActionResult> RecordVitals(NurseVitalsInput input, CancellationToken ct)
    {
        var row = await _workflows.RecordVitalsAsync(input, ActorId(), User.IsInRole("Admin"), ct);
        return row is null ? NotFound(new ProblemDetails { Title = "Appointment was not found or is closed.", Status = 404 }) : Ok(row);
    }
    private long ActorId() => long.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
}

[ApiController, Route("api/staff-directory"), Authorize(Policy = PermissionCatalog.StaffDirectoryRead)]
public sealed class StaffDirectoryController : ControllerBase
{
    private readonly ApplicationDbContext _db;
    public StaffDirectoryController(ApplicationDbContext db) => _db = db;
    [HttpGet("nurses")]
    public async Task<IActionResult> Nurses(CancellationToken ct)
    {
        var rows = await _db.UserRoles.AsNoTracking().Where(x => x.Role.Name == "Nurse" && x.User.IsActive)
            .Select(x => new { Id = x.UserId, Name = x.User.DisplayName ?? x.User.UserName }).OrderBy(x => x.Name).ToArrayAsync(ct);
        return Ok(rows);
    }
}

[ApiController, Route("api/pharmacy"), Authorize]
public sealed class PharmacyController : ControllerBase
{
    private readonly WorkflowService _workflows;
    public PharmacyController(WorkflowService workflows) => _workflows = workflows;
    [HttpGet("prescriptions"), Authorize(Policy = PermissionCatalog.PharmacyRead)]
    public Task<IReadOnlyCollection<PrescriptionQueueItem>> Queue([FromQuery] bool includeClosed, CancellationToken ct) => _workflows.PrescriptionQueueAsync(includeClosed, ct);
    [HttpPost("prescriptions/{id:long}/verify"), Authorize(Policy = PermissionCatalog.PharmacyWrite)]
    public async Task<IActionResult> Verify(long id, CancellationToken ct)
    { var result = await _workflows.VerifyPrescriptionAsync(id, ct); return result.Success ? NoContent() : Conflict(new ProblemDetails { Title = result.Error, Status = 409 }); }
    [HttpPost("prescriptions/{id:long}/dispense"), Authorize(Policy = PermissionCatalog.PharmacyWrite)]
    public async Task<IActionResult> Dispense(long id, DispenseInput input, CancellationToken ct)
    { var result = await _workflows.DispenseAsync(id, input, ActorId(), ct); return result.Error is null ? Ok(result.Result) : Conflict(new ProblemDetails { Title = result.Error, Status = 409 }); }
    [HttpPost("prescriptions/{id:long}/modification-requests"), Authorize(Policy = PermissionCatalog.PharmacyWrite)]
    public async Task<IActionResult> RequestModification(long id, ModificationRequestInput input, CancellationToken ct)
    {
        if (id <= 0) return BadRequest();
        var result = await _workflows.RequestModificationAsync(id, input, ActorId(), ct);
        return result.Error is null ? Created("/api/pharmacy/modification-requests", result.Request) : Conflict(new ProblemDetails { Title = result.Error, Status = 409 });
    }
    [HttpGet("modification-requests"), Authorize(Policy = PermissionCatalog.PharmacyModificationsRead)]
    public Task<IReadOnlyCollection<ModificationRequestDto>> ModificationRequests(CancellationToken ct) => _workflows.ModificationRequestsAsync(ct);
    [HttpPost("modification-requests/{id:long}/approve"), Authorize(Policy = PermissionCatalog.ConsultationsWrite)]
    public Task<IActionResult> ApproveModification(long id, ModificationDecisionInput input, CancellationToken ct) => Review(id, true, input, ct);
    [HttpPost("modification-requests/{id:long}/reject"), Authorize(Policy = PermissionCatalog.ConsultationsWrite)]
    public Task<IActionResult> RejectModification(long id, ModificationDecisionInput input, CancellationToken ct) => Review(id, false, input, ct);
    [HttpGet("stock"), Authorize(Policy = PermissionCatalog.InventoryWrite)]
    public Task<IReadOnlyCollection<MedicineStockItem>> Stock([FromQuery] string? search, CancellationToken ct) => _workflows.MedicineStockAsync(search, ct);
    [HttpPost("medicines"), Authorize(Policy = PermissionCatalog.InventoryWrite)]
    public async Task<IActionResult> CreateMedicine(MedicineInput input, CancellationToken ct)
    { try { return Ok(await _workflows.CreateMedicineAsync(input, ct)); } catch (Microsoft.EntityFrameworkCore.DbUpdateException) { return Conflict(new ProblemDetails { Title = "Barcode or medicine data already exists.", Status = 409 }); } }
    [HttpPost("medicines/{id:long}/batches"), Authorize(Policy = PermissionCatalog.InventoryWrite)]
    public async Task<IActionResult> ReceiveBatch(long id, MedicineBatchInput input, CancellationToken ct)
    { var result = await _workflows.ReceiveBatchAsync(id, input, ActorId(), ct); return result.Error is null ? Ok(result.Batch) : BadRequest(new ProblemDetails { Title = result.Error, Status = 400 }); }
    [HttpPost("batches/{id:long}/adjust"), Authorize(Policy = PermissionCatalog.InventoryWrite)]
    public async Task<IActionResult> AdjustStock(long id, StockAdjustmentInput input, CancellationToken ct)
    { var result = await _workflows.AdjustStockAsync(id, input, ActorId(), ct); return result.Success ? NoContent() : Conflict(new ProblemDetails { Title = result.Error, Status = 409 }); }
    [HttpGet("batches/{id:long}/movements"), Authorize(Policy = PermissionCatalog.InventoryWrite)]
    public Task<IReadOnlyCollection<Domain.Entities.StockMovement>> History(long id, CancellationToken ct) => _workflows.StockHistoryAsync(id, ct);

    private async Task<IActionResult> Review(long id, bool approve, ModificationDecisionInput input, CancellationToken ct)
    {
        var result = await _workflows.ReviewModificationAsync(id, approve, input.ReviewNote, ActorId(), User.IsInRole("Admin"), User.Identity?.Name ?? "Doctor", ct);
        return result.Success ? NoContent() : Conflict(new ProblemDetails { Title = result.Error, Status = 409 });
    }
    private long ActorId() => long.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
}

[ApiController, Route("api/laboratory"), Authorize(Policy = PermissionCatalog.LaboratoryRead)]
public sealed class LaboratoryController : ControllerBase
{
    private readonly WorkflowService _workflows;
    public LaboratoryController(WorkflowService workflows) => _workflows = workflows;
    [HttpGet("orders")] public Task<IReadOnlyCollection<object>> List(CancellationToken ct) => _workflows.LabOrdersAsync(ct);
    [HttpPost("orders"), Authorize(Policy = PermissionCatalog.ConsultationsWrite)]
    public async Task<IActionResult> Create(LabOrderInput input, CancellationToken ct)
    { var row = await _workflows.CreateLabOrderAsync(input, ActorId(), User.IsInRole("Admin"), ct); return row is null ? NotFound(new ProblemDetails { Title = "Appointment was not found or is not assigned to this doctor.", Status = 404 }) : Ok(row); }
    [HttpPost("orders/{id:long}/collect"), Authorize(Policy = PermissionCatalog.LaboratoryWrite)]
    public async Task<IActionResult> Collect(long id, CancellationToken ct) => await _workflows.CollectSampleAsync(id, ct) ? NoContent() : Conflict();
    [HttpPost("orders/{id:long}/results"), Authorize(Policy = PermissionCatalog.LaboratoryWrite)]
    public async Task<IActionResult> SaveResult(long id, LabResultInput input, CancellationToken ct)
    { var result = await _workflows.SaveLabResultAsync(id, input, ActorId(), ct); return result.Error is null ? Ok(result.Result) : Conflict(new ProblemDetails { Title = result.Error, Status = 409 }); }
    private long ActorId() => long.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
}
