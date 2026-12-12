using HealthHub.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace HealthHub.Application.Staff;

public sealed class StaffService
{
    private readonly ApplicationDbContext _db;
    public StaffService(ApplicationDbContext db) => _db = db;

    public async Task<IReadOnlyCollection<DepartmentDto>> DepartmentsAsync(CancellationToken ct) =>
        await _db.Departments.AsNoTracking().OrderBy(x => x.Name).Select(x => new DepartmentDto(x.Id, x.Name, x.Description)).ToArrayAsync(ct);

    public async Task<DepartmentDto> CreateDepartmentAsync(DepartmentInput input, CancellationToken ct)
    {
        var entity = new Department { Name = input.Name.Trim(), Description = input.Description?.Trim() };
        _db.Departments.Add(entity); await _db.SaveChangesAsync(ct);
        return new(entity.Id, entity.Name, entity.Description);
    }

    public async Task<DepartmentDto?> UpdateDepartmentAsync(long id, DepartmentInput input, CancellationToken ct)
    {
        var entity = await _db.Departments.SingleOrDefaultAsync(x => x.Id == id, ct);
        if (entity is null) return null;
        entity.Name = input.Name.Trim(); entity.Description = input.Description?.Trim();
        await _db.SaveChangesAsync(ct); return new(entity.Id, entity.Name, entity.Description);
    }

    public async Task<bool> DeleteDepartmentAsync(long id, CancellationToken ct)
    {
        var entity = await _db.Departments.SingleOrDefaultAsync(x => x.Id == id, ct);
        if (entity is null) return false;
        entity.IsDeleted = true; await _db.SaveChangesAsync(ct); return true;
    }

    public async Task<StaffPageDto<DoctorDto>> DoctorsAsync(string? search, int page, int pageSize, string? sortBy, bool descending, CancellationToken ct)
    {
        page = Math.Max(1, page); pageSize = Math.Clamp(pageSize, 1, 100);
        var query = _db.Doctors.AsNoTracking().Include(x => x.Department).AsQueryable();
        if (!string.IsNullOrWhiteSpace(search)) query = query.Where(x => x.Name.Contains(search) || x.Specialization.Contains(search) || x.Department.Name.Contains(search));
        var total = await query.CountAsync(ct);
        query = sortBy?.ToLowerInvariant() switch
        {
            "specialization" => descending ? query.OrderByDescending(x => x.Specialization) : query.OrderBy(x => x.Specialization),
            "fee" => descending ? query.OrderByDescending(x => x.ConsultationFee) : query.OrderBy(x => x.ConsultationFee),
            _ => descending ? query.OrderByDescending(x => x.Name) : query.OrderBy(x => x.Name)
        };
        var items = await query.Skip((page - 1) * pageSize).Take(pageSize)
            .Select(x => new DoctorDto(x.Id, x.Name, x.Specialization, x.Qualification, x.ConsultationFee, x.Availability, x.DepartmentId, x.Department.Name, x.UserId)).ToArrayAsync(ct);
        return new StaffPageDto<DoctorDto>(items, page, pageSize, total);
    }

    public async Task<DoctorDto?> GetDoctorAsync(long id, CancellationToken ct)
    {
        var entity = await _db.Doctors.AsNoTracking().Include(x => x.Department).SingleOrDefaultAsync(x => x.Id == id, ct);
        return entity is null ? null : ToDto(entity);
    }

    public async Task<DoctorDto?> SaveDoctorAsync(long? id, DoctorInput input, CancellationToken ct)
    {
        if (!await _db.Departments.AnyAsync(x => x.Id == input.DepartmentId, ct)) return null;
        if (input.UserId.HasValue && !await _db.UserRoles.AnyAsync(x => x.UserId == input.UserId && x.Role.Name == "Doctor", ct)) return null;
        var entity = id.HasValue ? await _db.Doctors.SingleOrDefaultAsync(x => x.Id == id, ct) : new Doctor();
        if (entity is null) return null;
        entity.Name = input.Name.Trim(); entity.Specialization = input.Specialization.Trim(); entity.Qualification = input.Qualification?.Trim();
        entity.ConsultationFee = input.ConsultationFee; entity.Availability = input.Availability; entity.DepartmentId = input.DepartmentId; entity.UserId = input.UserId;
        if (!id.HasValue) _db.Doctors.Add(entity);
        await _db.SaveChangesAsync(ct);
        await _db.Entry(entity).Reference(x => x.Department).LoadAsync(ct);
        return ToDto(entity);
    }

    public async Task<bool> DeleteDoctorAsync(long id, CancellationToken ct)
    {
        var entity = await _db.Doctors.SingleOrDefaultAsync(x => x.Id == id, ct);
        if (entity is null) return false;
        entity.IsDeleted = true; await _db.SaveChangesAsync(ct); return true;
    }

    private static DoctorDto ToDto(Doctor x) => new(x.Id, x.Name, x.Specialization, x.Qualification, x.ConsultationFee, x.Availability, x.DepartmentId, x.Department.Name, x.UserId);
}
