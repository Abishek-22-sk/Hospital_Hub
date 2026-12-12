using System.ComponentModel.DataAnnotations;

namespace HealthHub.Application.Consultations;

public sealed class ConsultationInput
{
    [Range(1, long.MaxValue)] public long AppointmentId { get; init; }
    [StringLength(2000)] public string? Diagnosis { get; init; }
    [StringLength(10000)] public string? Notes { get; init; }
    public Dictionary<string, string>? Vitals { get; init; }
    public List<PrescriptionInput> Prescriptions { get; init; } = new();
    public bool FinalizePrescription { get; init; }
}
public sealed class PrescriptionInput
{
    [Required, StringLength(160)] public string Medicine { get; init; } = "";
    [Required, StringLength(100)] public string Dose { get; init; } = "";
    [Required, StringLength(100)] public string Frequency { get; init; } = "";
    [Required, StringLength(100)] public string Duration { get; init; } = "";
    [StringLength(160)] public string? GenericName { get; init; }
    [StringLength(80)] public string? Strength { get; init; }
    [Range(1, 100000)] public int Quantity { get; init; } = 1;
    [StringLength(80)] public string? Route { get; init; }
    [StringLength(80)] public string? FoodInstruction { get; init; }
    [StringLength(1000)] public string? Instructions { get; init; }
}
public sealed record PrescriptionDto(string Medicine, string Dose, string Frequency, string Duration, string? GenericName = null,
    string? Strength = null, int Quantity = 1, string? Route = null, string? FoodInstruction = null, string? Instructions = null);
public sealed record ConsultationDto(long Id, long AppointmentId, long PatientId, string PatientName, long DoctorId, string DoctorName,
    DateTime AppointmentDate, string? Diagnosis, string? Notes, Dictionary<string, string>? Vitals, IReadOnlyCollection<PrescriptionDto> Prescriptions,
    string? PrescriptionNumber = null, string? PrescriptionStatus = null, int? PrescriptionVersion = null);
