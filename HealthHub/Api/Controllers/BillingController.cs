using HealthHub.Application.Billing;
using HealthHub.Application.Auth;
using HealthHub.Application.Workflows;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HealthHub.Controller;

[ApiController, Route("api/billing"), Authorize(Policy = PermissionCatalog.BillingRead)]
public sealed class BillingController : ControllerBase
{
    private readonly BillingService _service;
    private readonly WorkflowService _workflows;
    public BillingController(BillingService service, WorkflowService workflows) { _service = service; _workflows = workflows; }
    [HttpGet("pharmacy-invoices")]
    public Task<IReadOnlyCollection<PharmacyInvoiceDto>> PharmacyInvoices(CancellationToken ct) => _workflows.PharmacyInvoicesAsync(ct);
    [HttpPost("pharmacy-invoices/{id:long}/payments"), Authorize(Policy = PermissionCatalog.BillingWrite)]
    public async Task<IActionResult> PayPharmacyInvoice(long id, PharmacyPaymentInput input, CancellationToken ct)
    { var result = await _workflows.PayPharmacyInvoiceAsync(id, input, long.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!), ct); return result.Error is null ? Ok(result.Invoice) : BadRequest(new ProblemDetails { Title = result.Error, Status = 400 }); }
    [HttpGet("invoices")]
    public async Task<ActionResult<object>> List([FromQuery] int page = 1, [FromQuery] int pageSize = 20, CancellationToken ct = default)
    { var result = await _service.ListAsync(page, pageSize, ct); return Ok(new { result.Items, result.Total, Page = page, PageSize = pageSize }); }
    [HttpGet("invoices/{id:long}")]
    public async Task<ActionResult<InvoiceDto>> Get(long id, CancellationToken ct)
    { var item = await _service.GetAsync(id, ct); return item is null ? NotFound() : Ok(item); }
    [HttpPost("invoices"), Authorize(Policy = PermissionCatalog.BillingWrite)]
    public async Task<ActionResult<InvoiceDto>> Create(InvoiceInput input, CancellationToken ct)
    { var (item, error) = await _service.CreateAsync(input, ct); if (error is not null) return Conflict(new ProblemDetails { Title = error, Status = 409 }); return CreatedAtAction(nameof(Get), new { id = item!.Id }, item); }
    [HttpPost("invoices/{id:long}/payments"), Authorize(Policy = PermissionCatalog.BillingWrite)]
    public async Task<ActionResult<InvoiceDto>> Pay(long id, PaymentInput input, CancellationToken ct)
    { var (payment, invoice, error) = await _service.AddPaymentAsync(id, input, ct); return error is null ? Ok(new { Payment = payment, Invoice = invoice }) : BadRequest(new ProblemDetails { Title = error, Status = error.Contains("not found") ? 404 : 400 }); }
}
