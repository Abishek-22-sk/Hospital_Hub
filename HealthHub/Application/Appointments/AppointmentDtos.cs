using System.ComponentModel.DataAnnotations;
using HealthHub.Domain.Entities;

namespace HealthHub.Application.Appointments;

public sealed class AppointmentInput
{
    [Range(1, long.MaxValue)] public long PatientId { get; init; }
    [Range(1, long.MaxValue)] public long DoctorId { get; init; }
    public long? AssignedNurseUserId { get; init; }
    public DateTime StartsAt { get; init; }
    public DateTime EndsAt { get; init; }
    [StringLength(500)] public string? Reason { get; init; }
}
public sealed record AppointmentDto(long Id, long PatientId, string PatientName, long DoctorId, string DoctorName,
    DateTime StartsAt, DateTime EndsAt, AppointmentStatus Status, string? Reason, long? AssignedNurseUserId = null);
