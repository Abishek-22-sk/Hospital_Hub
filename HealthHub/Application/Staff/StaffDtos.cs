using System.ComponentModel.DataAnnotations;

namespace HealthHub.Application.Staff;

public sealed class DepartmentInput
{
    [Required, StringLength(100)] public string Name { get; init; } = "";
    [StringLength(500)] public string? Description { get; init; }
}
public sealed record DepartmentDto(long Id, string Name, string? Description);
public sealed record StaffPageDto<T>(IReadOnlyCollection<T> Items, int Page, int PageSize, int TotalCount);
public sealed class DoctorInput
{
    [Required, StringLength(160)] public string Name { get; init; } = "";
    [Required, StringLength(100)] public string Specialization { get; init; } = "";
    [StringLength(160)] public string? Qualification { get; init; }
    [Range(0, 1000000)] public decimal ConsultationFee { get; init; }
    public string? Availability { get; init; }
    [Range(1, long.MaxValue)] public long DepartmentId { get; init; }
    public long? UserId { get; init; }
}
public sealed record DoctorDto(long Id, string Name, string Specialization, string? Qualification, decimal ConsultationFee, string? Availability, long DepartmentId, string DepartmentName, long? UserId = null);
