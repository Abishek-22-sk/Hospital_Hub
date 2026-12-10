using System.ComponentModel.DataAnnotations;
using HealthHub.Domain.Entities;

namespace HealthHub.Application.Billing;

public sealed class InvoiceInput
{
    [Range(1, long.MaxValue)] public long ConsultationId { get; init; }
    [Range(0, 100)] public decimal TaxPercent { get; init; }
    [Range(0, 1000000)] public decimal Discount { get; init; }
    [MinLength(1)] public List<InvoiceItemInput> Items { get; init; } = new();
}
public sealed class InvoiceItemInput
{
    [Required, StringLength(200)] public string Description { get; init; } = "";
    [Range(1, 10000)] public int Quantity { get; init; }
    [Range(0, 1000000)] public decimal UnitPrice { get; init; }
}
public sealed class PaymentInput
{
    [Range(0.01, 10000000)] public decimal Amount { get; init; }
    public PaymentMethod Method { get; init; }
    [StringLength(200)] public string? Reference { get; init; }
}
public sealed record InvoiceItemDto(string Description, int Quantity, decimal UnitPrice, decimal Amount);
public sealed record PaymentDto(long Id, decimal Amount, PaymentMethod Method, DateTime PaidAt, string? Reference);
public sealed record InvoiceDto(long Id, string InvoiceNumber, long ConsultationId, long PatientId, string PatientName,
    decimal Subtotal, decimal Tax, decimal Discount, decimal Total, decimal Paid, InvoiceStatus Status,
    IReadOnlyCollection<InvoiceItemDto> Items, IReadOnlyCollection<PaymentDto> Payments);
