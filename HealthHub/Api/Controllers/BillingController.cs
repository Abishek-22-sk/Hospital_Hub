using HealthHub.Application.Billing;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HealthHub.Controller;

[ApiController, Route("api/billing"), Authorize(Roles = "Admin,Billing,Receptionist")]
public sealed class BillingController : ControllerBase
{
    private readonly BillingService _service;
    public BillingController(BillingService service) => _service = service;
    [HttpGet("invoices")]
    public async Task<ActionResult<object>> List([FromQuery] int page = 1, [FromQuery] int pageSize = 20, CancellationToken ct = default)
    { var result = await _service.ListAsync(page, pageSize, ct); return Ok(new { result.Items, result.Total, Page = page, PageSize = pageSize }); }
    [HttpGet("invoices/{id:long}")]
    public async Task<ActionResult<InvoiceDto>> Get(long id, CancellationToken ct)
    { var item = await _service.GetAsync(id, ct); return item is null ? NotFound() : Ok(item); }
    [HttpPost("invoices")]
    public async Task<ActionResult<InvoiceDto>> Create(InvoiceInput input, CancellationToken ct)
    { var (item, error) = await _service.CreateAsync(input, ct); if (error is not null) return Conflict(new ProblemDetails { Title = error, Status = 409 }); return CreatedAtAction(nameof(Get), new { id = item!.Id }, item); }
    [HttpPost("invoices/{id:long}/payments")]
    public async Task<ActionResult<InvoiceDto>> Pay(long id, PaymentInput input, CancellationToken ct)
    { var (payment, invoice, error) = await _service.AddPaymentAsync(id, input, ct); return error is null ? Ok(new { Payment = payment, Invoice = invoice }) : BadRequest(new ProblemDetails { Title = error, Status = error.Contains("not found") ? 404 : 400 }); }
}
