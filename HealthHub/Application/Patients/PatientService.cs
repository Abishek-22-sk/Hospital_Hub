using HealthHub.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace HealthHub.Application.Patients;

public sealed class PatientService
{
    private readonly ApplicationDbContext _db;
    public PatientService(ApplicationDbContext db) => _db = db;

    public async Task<PageDto<PatientDto>> SearchAsync(string? search, int page, int pageSize, string? sortBy, bool descending, CancellationToken ct)
    {
        page = Math.Max(page, 1);
        pageSize = Math.Clamp(pageSize, 1, 100);
        var query = _db.Patients.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(search))
            query = query.Where(x => x.Name.Contains(search) || x.Phone.Contains(search) || x.Mrn.Contains(search));
        var total = await query.CountAsync(ct);
        query = sortBy?.ToLowerInvariant() switch
        {
            "phone" => descending ? query.OrderByDescending(x => x.Phone) : query.OrderBy(x => x.Phone),
            "mrn" => descending ? query.OrderByDescending(x => x.Mrn) : query.OrderBy(x => x.Mrn),
            _ => descending ? query.OrderByDescending(x => x.Name) : query.OrderBy(x => x.Name)
        };
        var rows = (await query.Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct)).Select(ToDto).ToArray();
        return new PageDto<PatientDto>(rows, page, pageSize, total);
    }

    public async Task<PatientDto?> GetAsync(long id, CancellationToken ct)
    {
        var patient = await _db.Patients.AsNoTracking().SingleOrDefaultAsync(x => x.Id == id, ct);
        return patient is null ? null : ToDto(patient);
    }

    public async Task<PatientDto> CreateAsync(PatientInput input, CancellationToken ct)
    {
        var patient = new Patient { Mrn = $"HH-{Guid.NewGuid():N}"[..15].ToUpperInvariant() };
        Apply(patient, input);
        _db.Patients.Add(patient);
        await _db.SaveChangesAsync(ct);
        return ToDto(patient);
    }

    public async Task<PatientDto?> UpdateAsync(long id, PatientInput input, CancellationToken ct)
    {
        var patient = await _db.Patients.SingleOrDefaultAsync(x => x.Id == id, ct);
        if (patient is null) return null;
        Apply(patient, input);
        await _db.SaveChangesAsync(ct);
        return ToDto(patient);
    }

    public async Task<bool> DeleteAsync(long id, CancellationToken ct)
    {
        var patient = await _db.Patients.SingleOrDefaultAsync(x => x.Id == id, ct);
        if (patient is null) return false;
        patient.IsDeleted = true;
        await _db.SaveChangesAsync(ct);
        return true;
    }

    private static void Apply(Patient target, PatientInput source)
    {
        target.Name = source.Name.Trim(); target.Gender = source.Gender.Trim(); target.DateOfBirth = source.DateOfBirth;
        target.Phone = source.Phone.Trim(); target.Email = source.Email?.Trim(); target.Address = source.Address?.Trim();
        target.BloodGroup = source.BloodGroup?.Trim(); target.EmergencyContact = source.EmergencyContact?.Trim(); target.Allergies = source.Allergies?.Trim();
    }

    private static PatientDto ToDto(Patient x) => new(x.Id, x.Mrn, x.Name, x.Gender, x.DateOfBirth, x.Phone, x.Email, x.Address, x.BloodGroup, x.EmergencyContact, x.Allergies);
}
