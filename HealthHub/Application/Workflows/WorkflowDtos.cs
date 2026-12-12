using System.ComponentModel.DataAnnotations;
using HealthHub.Domain.Entities;

namespace HealthHub.Application.Workflows;

public sealed class NurseVitalsInput
{
    [Range(1, long.MaxValue)] public long AppointmentId { get; init; }
    [StringLength(20)] public string? BloodPressure { get; init; }
    [Range(25, 45)] public decimal? TemperatureCelsius { get; init; }
    [Range(20, 250)] public int? PulseBpm { get; init; }
    [Range(0.2, 500)] public decimal? WeightKg { get; init; }
    [Range(20, 250)] public decimal? HeightCm { get; init; }
    [StringLength(2000)] public string? AssessmentNotes { get; init; }
}
public sealed class LabOrderInput
{
    [Range(1, long.MaxValue)] public long AppointmentId { get; init; }
    [Required, StringLength(160)] public string TestName { get; init; } = "";
    [StringLength(1000)] public string? Instructions { get; init; }
}
public sealed class LabResultInput
{
    [Required, StringLength(12000)] public string ResultText { get; init; } = "";
    [StringLength(500)] public string? ReportReference { get; init; }
}
public sealed class MedicineInput
{
    [Required, StringLength(160)] public string Name { get; init; } = "";
    [Required, StringLength(160)] public string GenericName { get; init; } = "";
    [StringLength(160)] public string? Brand { get; init; }
    [Required, StringLength(80)] public string Strength { get; init; } = "";
    [Required, StringLength(80)] public string DosageForm { get; init; } = "";
    [StringLength(160)] public string? Manufacturer { get; init; }
    [StringLength(80)] public string? Barcode { get; init; }
    [Range(0, 1000000)] public int ReorderLevel { get; init; }
}
public sealed class MedicineBatchInput
{
    [Required, StringLength(80)] public string BatchNumber { get; init; } = "";
    public DateOnly ExpiryDate { get; init; }
    public DateOnly PurchaseDate { get; init; }
    [Range(0, 1000000)] public decimal PurchasePrice { get; init; }
    [Range(0, 1000000)] public decimal SellingPrice { get; init; }
    [Range(1, 1000000)] public int Quantity { get; init; }
    [StringLength(160)] public string? Supplier { get; init; }
}
public sealed class StockAdjustmentInput
{
    [Range(-1000000, 1000000)] public int QuantityDelta { get; init; }
    [Required, StringLength(500)] public string Reason { get; init; } = "";
}
public sealed class DispenseInput { [MinLength(1)] public List<DispenseLineInput> Items { get; init; } = []; }
public sealed class DispenseLineInput
{
    [Range(1, long.MaxValue)] public long PrescriptionItemId { get; init; }
    [Range(1, long.MaxValue)] public long BatchId { get; init; }
    [Range(1, 100000)] public int Quantity { get; init; }
}
public sealed class ModificationRequestInput
{
    [Range(1, long.MaxValue)] public long PrescriptionItemId { get; init; }
    [Required, StringLength(1000)] public string Reason { get; init; } = "";
    [StringLength(300)] public string? ProposedAlternative { get; init; }
}
public sealed class ModificationDecisionInput { [StringLength(1000)] public string? ReviewNote { get; init; } }
public sealed class PharmacyPaymentInput
{
    [Range(0.01, 100000000)] public decimal Amount { get; init; }
    public PaymentMethod Method { get; init; }
    [StringLength(160)] public string? Reference { get; init; }
}
public sealed record PrescriptionQueueItem(long Id, string Number, string Status, int Version, DateTime? FinalizedAt,
    long PatientId, string PatientName, string Mrn, string DoctorName, string Department, DateTime AppointmentDate,
    IReadOnlyCollection<PrescriptionQueueLine> Items);
public sealed record PrescriptionQueueLine(long Id, string Medicine, string? GenericName, string? Strength, string Dose,
    string Frequency, string Duration, int Quantity, string? Route, string? FoodInstruction, string? Instructions, int DispensedQuantity);
public sealed record MedicineStockItem(long Id, string Name, string GenericName, string? Brand, string Strength,
    string DosageForm, int ReorderLevel, int AvailableQuantity, IReadOnlyCollection<MedicineBatchStock> Batches);
public sealed record MedicineBatchStock(long Id, string BatchNumber, DateOnly ExpiryDate, decimal SellingPrice,
    int AvailableQuantity, string? Supplier, bool Expired);
public sealed record DispenseResult(long PrescriptionId, string Status, decimal InvoiceTotal, string? InvoiceNumber, string InvoiceStatus = "Pending");
public sealed record PharmacyInvoiceDto(long Id, string InvoiceNumber, string PatientName, string PatientMrn,
    decimal Total, decimal Paid, string Status, DateTime CreatedAt, IReadOnlyCollection<PharmacyInvoiceLineDto> Items);
public sealed record PharmacyInvoiceLineDto(string Medicine, string BatchNumber, int Quantity, decimal UnitPrice, decimal Amount);
public sealed record ModificationRequestDto(long Id, long PrescriptionId, string PrescriptionNumber, long ItemId,
    string Medicine, string Reason, string? ProposedAlternative, string Status, string Pharmacist, DateTime CreatedAt);
public sealed record PatientMedicalRecordDto(long Id, string Mrn, string Name, string Gender, DateOnly? DateOfBirth,
    string Phone, string? Email, string? Address, string? BloodGroup, string? Allergies,
    IReadOnlyCollection<MedicalVisitDto> Visits, IReadOnlyCollection<NurseVitalsDto> Vitals,
    IReadOnlyCollection<MedicalLabResultDto> LaboratoryResults, IReadOnlyCollection<MedicalInvoiceDto> Invoices);
public sealed record MedicalVisitDto(long AppointmentId, DateTime StartsAt, string Status, string Doctor,
    string? Diagnosis, string? Notes, IReadOnlyCollection<PrescriptionQueueLine> Prescriptions);
public sealed record NurseVitalsDto(DateTime RecordedAt, string? BloodPressure, decimal? TemperatureCelsius,
    int? PulseBpm, decimal? WeightKg, decimal? HeightCm, string? AssessmentNotes, string Nurse);
public sealed record MedicalLabResultDto(string TestName, string Status, string? Result, DateTime OrderedAt, DateTime? CompletedAt);
public sealed record MedicalInvoiceDto(string InvoiceNumber, decimal Total, decimal Paid, string Status, DateTime CreatedAt);
