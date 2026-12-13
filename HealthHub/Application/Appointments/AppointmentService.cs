using HealthHub.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace HealthHub.Application.Appointments;

public sealed class AppointmentService
{
    private readonly ApplicationDbContext _db;
    public AppointmentService(ApplicationDbContext db) => _db = db;

    public async Task<(IReadOnlyCollection<AppointmentDto> Items, int Total)> ListAsync(DateTimeOffset? from, DateTimeOffset? to, int page, int pageSize, CancellationToken ct, long? doctorUserId = null)
    {
        page = Math.Max(1, page); pageSize = Math.Clamp(pageSize, 1, 100);
        var query = _db.Appointments.AsNoTracking().Include(x => x.Patient).Include(x => x.Doctor).AsQueryable();
        if (doctorUserId.HasValue) query = query.Where(x => x.Doctor.UserId == doctorUserId.Value);
        if (from.HasValue) query = query.Where(x => x.StartsAt >= from.Value.UtcDateTime);
        if (to.HasValue) query = query.Where(x => x.StartsAt < to.Value.UtcDateTime);
        var total = await query.CountAsync(ct);
        var rows = await query.OrderBy(x => x.StartsAt).Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);
        return (rows.Select(ToDto).ToArray(), total);
    }

    public async Task<AppointmentDto?> GetAsync(long id, CancellationToken ct)
    {
        var entity = await _db.Appointments.AsNoTracking().Include(x => x.Patient).Include(x => x.Doctor).SingleOrDefaultAsync(x => x.Id == id, ct);
        return entity is null ? null : ToDto(entity);
    }

    public Task<long?> DoctorIdForUserAsync(long userId, CancellationToken ct) =>
        _db.Doctors.Where(x => x.UserId == userId).Select(x => (long?)x.Id).SingleOrDefaultAsync(ct);

    public async Task<(AppointmentDto? Appointment, string? Error)> CreateAsync(AppointmentInput input, CancellationToken ct)
    {
        if (input.EndsAt <= input.StartsAt) return (null, "Appointment end must be after its start.");
        var patientName = await _db.Patients.AsNoTracking().Where(x => x.Id == input.PatientId).Select(x => x.Name).SingleOrDefaultAsync(ct);
        var doctorName = await _db.Doctors.AsNoTracking().Where(x => x.Id == input.DoctorId).Select(x => x.Name).SingleOrDefaultAsync(ct);
        if (patientName is null || doctorName is null)
            return (null, "Patient or doctor was not found.");
        if (input.AssignedNurseUserId.HasValue && !await _db.UserRoles.AnyAsync(x => x.UserId == input.AssignedNurseUserId && x.Role.Name == "Nurse", ct)) return (null, "Assigned nurse account was not found.");
        await using var transaction = await _db.Database.BeginTransactionAsync(ct);
        await LockDoctorAsync(input.DoctorId, ct);
        if (await _db.Appointments.AnyAsync(x => x.DoctorId == input.DoctorId && x.Status != AppointmentStatus.Cancelled && x.Status != AppointmentStatus.NoShow && x.StartsAt < input.EndsAt && x.EndsAt > input.StartsAt, ct))
            return (null, "Doctor already has an appointment during this time.");
        var entity = new Appointment { PatientId = input.PatientId, DoctorId = input.DoctorId, StartsAt = input.StartsAt,
            EndsAt = input.EndsAt, Reason = input.Reason?.Trim(), AssignedNurseUserId = input.AssignedNurseUserId };
        _db.Appointments.Add(entity);
        try { await _db.SaveChangesAsync(ct); await transaction.CommitAsync(ct); }
        catch (DbUpdateException) { return (null, "Doctor already has an appointment at this start time."); }
        return (new AppointmentDto(entity.Id, entity.PatientId, patientName, entity.DoctorId, doctorName, entity.StartsAt, entity.EndsAt, entity.Status, entity.Reason, entity.AssignedNurseUserId), null);
    }

    public async Task<(AppointmentDto? Appointment, string? Error)> RescheduleAsync(long id, AppointmentInput input, CancellationToken ct)
    {
        if (input.EndsAt <= input.StartsAt) return (null, "Appointment end must be after its start.");
        var entity = await _db.Appointments.SingleOrDefaultAsync(x => x.Id == id, ct);
        if (entity is null) return (null, "Appointment was not found.");
        if (entity.Status is AppointmentStatus.Completed or AppointmentStatus.Cancelled) return (null, "This appointment can no longer be rescheduled.");
        if (!await _db.Patients.AnyAsync(x => x.Id == input.PatientId, ct) || !await _db.Doctors.AnyAsync(x => x.Id == input.DoctorId, ct))
            return (null, "Patient or doctor was not found.");
        if (input.AssignedNurseUserId.HasValue && !await _db.UserRoles.AnyAsync(x => x.UserId == input.AssignedNurseUserId && x.Role.Name == "Nurse", ct)) return (null, "Assigned nurse account was not found.");
        await using var transaction = await _db.Database.BeginTransactionAsync(ct);
        foreach (var doctorId in new[] { entity.DoctorId, input.DoctorId }.Distinct().Order()) await LockDoctorAsync(doctorId, ct);
        if (await _db.Appointments.AnyAsync(x => x.Id != id && x.DoctorId == input.DoctorId && x.Status != AppointmentStatus.Cancelled && x.Status != AppointmentStatus.NoShow && x.StartsAt < input.EndsAt && x.EndsAt > input.StartsAt, ct))
            return (null, "Doctor already has an appointment during this time.");
        entity.PatientId = input.PatientId; entity.DoctorId = input.DoctorId; entity.StartsAt = input.StartsAt; entity.EndsAt = input.EndsAt; entity.Reason = input.Reason?.Trim(); entity.AssignedNurseUserId = input.AssignedNurseUserId;
        try { await _db.SaveChangesAsync(ct); await transaction.CommitAsync(ct); }
        catch (DbUpdateException) { return (null, "Doctor already has an appointment at this start time."); }
        return (await GetAsync(id, ct), null);
    }

    public async Task<(AppointmentDto? Appointment, string? Error)> SetStatusAsync(long id, AppointmentStatus status, CancellationToken ct)
    {
        var entity = await _db.Appointments.SingleOrDefaultAsync(x => x.Id == id, ct);
        if (entity is null) return (null, "Appointment was not found.");
        if (entity.Status == AppointmentStatus.Completed || entity.Status == AppointmentStatus.Cancelled) return (null, "This appointment is already closed.");
        entity.Status = status; await _db.SaveChangesAsync(ct);
        return (await GetAsync(id, ct), null);
    }

    private static AppointmentDto ToDto(Appointment x) => new(x.Id, x.PatientId, x.Patient.Name, x.DoctorId, x.Doctor.Name, x.StartsAt, x.EndsAt, x.Status, x.Reason, x.AssignedNurseUserId);

    private Task<int> LockDoctorAsync(long doctorId, CancellationToken ct) =>
        _db.Database.ProviderName == "Microsoft.EntityFrameworkCore.InMemory"
            ? Task.FromResult(0)
            : _db.Database.ExecuteSqlInterpolatedAsync($"SELECT id FROM doctors WHERE id = {doctorId} FOR UPDATE", ct);
}
