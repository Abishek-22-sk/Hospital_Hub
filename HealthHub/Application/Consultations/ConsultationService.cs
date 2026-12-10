using System.Text.Json;
using HealthHub.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace HealthHub.Application.Consultations;

public sealed class ConsultationService
{
    private readonly ApplicationDbContext _db;
    public ConsultationService(ApplicationDbContext db) => _db = db;

    public async Task<(ConsultationDto? Item, string? Error)> SaveAsync(ConsultationInput input, CancellationToken ct)
    {
        var appointment = await _db.Appointments.Include(x => x.Consultation).ThenInclude(x => x!.Prescriptions).ThenInclude(x => x.Items)
            .Include(x => x.Patient).Include(x => x.Doctor).SingleOrDefaultAsync(x => x.Id == input.AppointmentId, ct);
        if (appointment is null) return (null, "Appointment was not found.");
        if (appointment.Status is AppointmentStatus.Cancelled or AppointmentStatus.NoShow) return (null, "Cannot add a consultation to a cancelled or missed appointment.");
        var consultation = appointment.Consultation;
        if (consultation is null)
        {
            consultation = new Consultation { Appointment = appointment };
            _db.Consultations.Add(consultation);
        }
        consultation.Diagnosis = input.Diagnosis?.Trim(); consultation.Notes = input.Notes?.Trim();
        consultation.VitalsJson = input.Vitals is null ? null : JsonSerializer.Serialize(input.Vitals);
        foreach (var old in consultation.Prescriptions.ToArray()) _db.Prescriptions.Remove(old);
        consultation.Prescriptions = input.Prescriptions.Select(p => new Prescription
        {
            Items = { new PrescriptionItem { Medicine = p.Medicine.Trim(), Dose = p.Dose.Trim(), Frequency = p.Frequency.Trim(), Duration = p.Duration.Trim() } }
        }).ToList();
        appointment.Status = AppointmentStatus.Completed;
        await _db.SaveChangesAsync(ct);
        return (await GetAsync(consultation.Id, ct), null);
    }

    public async Task<IReadOnlyCollection<ConsultationDto>> HistoryAsync(long patientId, CancellationToken ct)
    {
        var rows = await _db.Consultations.AsNoTracking().Include(x => x.Appointment).ThenInclude(x => x.Patient)
            .Include(x => x.Appointment).ThenInclude(x => x.Doctor).Include(x => x.Prescriptions).ThenInclude(x => x.Items)
            .Where(x => x.Appointment.PatientId == patientId).OrderByDescending(x => x.Appointment.StartsAt).ToListAsync(ct);
        return rows.Select(ToDto).ToArray();
    }

    private async Task<ConsultationDto?> GetAsync(long id, CancellationToken ct)
    {
        var row = await _db.Consultations.AsNoTracking().Include(x => x.Appointment).ThenInclude(x => x.Patient)
            .Include(x => x.Appointment).ThenInclude(x => x.Doctor).Include(x => x.Prescriptions).ThenInclude(x => x.Items)
            .SingleOrDefaultAsync(x => x.Id == id, ct);
        return row is null ? null : ToDto(row);
    }

    private static ConsultationDto ToDto(Consultation x) => new(x.Id, x.AppointmentId, x.Appointment.PatientId, x.Appointment.Patient.Name,
        x.Appointment.DoctorId, x.Appointment.Doctor.Name, x.Appointment.StartsAt, x.Diagnosis, x.Notes,
        x.VitalsJson is null ? null : JsonSerializer.Deserialize<Dictionary<string, string>>(x.VitalsJson),
        x.Prescriptions.SelectMany(p => p.Items).Select(i => new PrescriptionDto(i.Medicine, i.Dose, i.Frequency, i.Duration)).ToArray());
}
