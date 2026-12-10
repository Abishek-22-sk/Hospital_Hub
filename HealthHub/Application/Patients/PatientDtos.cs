using System.ComponentModel.DataAnnotations;
using HealthHub.Domain.Entities;

namespace HealthHub.Application.Patients;

public sealed class PatientInput
{
    [Required, StringLength(160)] public string Name { get; init; } = "";
    [Required] public PatientGender? Gender { get; init; }
    public DateOnly? DateOfBirth { get; init; }
    [Required, Phone, StringLength(30)] public string Phone { get; init; } = "";
    [EmailAddress, StringLength(254)] public string? Email { get; init; }
    [StringLength(500)] public string? Address { get; init; }
    [StringLength(10)] public string? BloodGroup { get; init; }
    [StringLength(160)] public string? EmergencyContact { get; init; }
    [StringLength(2000)] public string? Allergies { get; init; }
}

public sealed record PatientDto(long Id, string Mrn, string Name, PatientGender Gender, DateOnly? DateOfBirth,
    string Phone, string? Email, string? Address, string? BloodGroup, string? EmergencyContact, string? Allergies);
public sealed record PageDto<T>(IReadOnlyCollection<T> Items, int Page, int PageSize, int TotalCount);
