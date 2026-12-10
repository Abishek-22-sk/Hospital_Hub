using HealthHub.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace HealthHub.Application.Billing;

public sealed class BillingService
{
    private readonly ApplicationDbContext _db;
    public BillingService(ApplicationDbContext db) => _db = db;

    public async Task<(InvoiceDto? Item, string? Error)> CreateAsync(InvoiceInput input, CancellationToken ct)
    {
        if (!await _db.Consultations.AnyAsync(x => x.Id == input.ConsultationId, ct)) return (null, "Consultation was not found.");
        if (await _db.Invoices.AnyAsync(x => x.ConsultationId == input.ConsultationId, ct)) return (null, "An invoice already exists for this consultation.");
        var items = input.Items.Select(x => new InvoiceItem { Description = x.Description.Trim(), Quantity = x.Quantity,
            UnitPrice = x.UnitPrice, Amount = decimal.Round(x.UnitPrice * x.Quantity, 2) }).ToList();
        var subtotal = items.Sum(x => x.Amount);
        var tax = decimal.Round(subtotal * input.TaxPercent / 100m, 2);
        if (input.Discount > subtotal + tax) return (null, "Discount cannot exceed the invoice amount.");
        var invoice = new Invoice { ConsultationId = input.ConsultationId,
            InvoiceNumber = $"HH-{DateTime.UtcNow:yyyyMMdd}-{Guid.NewGuid():N}"[..24].ToUpperInvariant(),
            Tax = tax, Discount = input.Discount, Total = subtotal + tax - input.Discount, Items = items };
        _db.Invoices.Add(invoice);
        await _db.SaveChangesAsync(ct);
        return (await GetAsync(invoice.Id, ct), null);
    }

    public async Task<(IReadOnlyCollection<InvoiceDto> Items, int Total)> ListAsync(int page, int pageSize, CancellationToken ct)
    {
        page = Math.Max(1, page); pageSize = Math.Clamp(pageSize, 1, 100);
        var total = await _db.Invoices.CountAsync(ct);
        var ids = await _db.Invoices.OrderByDescending(x => x.CreatedAt).Skip((page - 1) * pageSize).Take(pageSize).Select(x => x.Id).ToListAsync(ct);
        var items = new List<InvoiceDto>(ids.Count);
        foreach (var id in ids) { var item = await GetAsync(id, ct); if (item is not null) items.Add(item); }
        return (items, total);
    }

    public async Task<InvoiceDto?> GetAsync(long id, CancellationToken ct)
    {
        var invoice = await _db.Invoices.AsNoTracking().Include(x => x.Items).Include(x => x.Payments)
            .Include(x => x.Consultation).ThenInclude(x => x.Appointment).ThenInclude(x => x.Patient)
            .SingleOrDefaultAsync(x => x.Id == id, ct);
        return invoice is null ? null : ToDto(invoice);
    }

    public async Task<(PaymentDto? Payment, InvoiceDto? Invoice, string? Error)> AddPaymentAsync(long invoiceId, PaymentInput input, CancellationToken ct)
    {
        var invoice = await _db.Invoices.Include(x => x.Payments).SingleOrDefaultAsync(x => x.Id == invoiceId, ct);
        if (invoice is null) return (null, null, "Invoice was not found.");
        var remaining = invoice.Total - invoice.Payments.Sum(x => x.Amount);
        if (input.Amount <= 0 || input.Amount > remaining) return (null, null, "Payment amount must be positive and cannot exceed the balance due.");
        var payment = new Payment { InvoiceId = invoiceId, Amount = decimal.Round(input.Amount, 2), Method = input.Method, Reference = input.Reference?.Trim() };
        _db.Payments.Add(payment);
        invoice.Status = input.Amount == remaining ? InvoiceStatus.Paid : InvoiceStatus.PartiallyPaid;
        await _db.SaveChangesAsync(ct);
        return (new PaymentDto(payment.Id, payment.Amount, payment.Method, payment.PaidAt, payment.Reference), await GetAsync(invoiceId, ct), null);
    }

    private static InvoiceDto ToDto(Invoice x)
    {
        var subtotal = x.Items.Sum(i => i.Amount);
        return new InvoiceDto(x.Id, x.InvoiceNumber, x.ConsultationId, x.Consultation.Appointment.PatientId,
            x.Consultation.Appointment.Patient.Name, subtotal, x.Tax, x.Discount, x.Total, x.Payments.Sum(p => p.Amount), x.Status,
            x.Items.Select(i => new InvoiceItemDto(i.Description, i.Quantity, i.UnitPrice, i.Amount)).ToArray(),
            x.Payments.OrderBy(p => p.PaidAt).Select(p => new PaymentDto(p.Id, p.Amount, p.Method, p.PaidAt, p.Reference)).ToArray());
    }
}
