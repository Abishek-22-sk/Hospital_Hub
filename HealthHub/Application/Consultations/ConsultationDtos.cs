using System.ComponentModel.DataAnnotations;

namespace HealthHub.Application.Consultations;

public sealed class ConsultationInput
{
    [Range(1, long.MaxValue)] public long AppointmentId { get; init; }
    [StringLength(2000)] public string? Diagnosis { get; init; }
    [StringLength(10000)] public string? Notes { get; init; }
    public Dictionary<string, string>? Vitals { get; init; }
    public List<PrescriptionInput> Prescriptions { get; init; } = new();
}
public sealed class PrescriptionInput
{
    [Required, StringLength(160)] public string Medicine { get; init; } = "";
    [Required, StringLength(100)] public string Dose { get; init; } = "";
    [Required, StringLength(100)] public string Frequency { get; init; } = "";
    [Required, StringLength(100)] public string Duration { get; init; } = "";
}
public sealed record PrescriptionDto(string Medicine, string Dose, string Frequency, string Duration);
public sealed record ConsultationDto(long Id, long AppointmentId, long PatientId, string PatientName, long DoctorId, string DoctorName,
    DateTime AppointmentDate, string? Diagnosis, string? Notes, Dictionary<string, string>? Vitals, IReadOnlyCollection<PrescriptionDto> Prescriptions);
