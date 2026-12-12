using System.Text.Json;
using HealthHub.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace HealthHub.Application.Consultations;

public sealed class ConsultationService
{
    private readonly ApplicationDbContext _db;
    public ConsultationService(ApplicationDbContext db) => _db = db;

    public async Task<(ConsultationDto? Item, string? Error)> SaveAsync(ConsultationInput input, long actorUserId, bool isAdmin, CancellationToken ct)
    {
        var appointment = await _db.Appointments.Include(x => x.Consultation).ThenInclude(x => x!.Prescriptions).ThenInclude(x => x.Items)
            .Include(x => x.Patient).Include(x => x.Doctor).SingleOrDefaultAsync(x => x.Id == input.AppointmentId, ct);
        if (appointment is null) return (null, "Appointment was not found.");
        if (!isAdmin && appointment.Doctor.UserId != actorUserId) return (null, "This appointment is not assigned to the signed-in doctor.");
        if (appointment.Status is AppointmentStatus.Cancelled or AppointmentStatus.NoShow) return (null, "Cannot add a consultation to a cancelled or missed appointment.");
        var consultation = appointment.Consultation;
        if (consultation is null)
        {
            consultation = new Consultation { Appointment = appointment };
            _db.Consultations.Add(consultation);
        }
        consultation.Diagnosis = input.Diagnosis?.Trim(); consultation.Notes = input.Notes?.Trim();
        consultation.VitalsJson = input.Vitals is null ? null : JsonSerializer.Serialize(input.Vitals);
        if (input.Prescriptions.Count > 0)
        {
            if (consultation.Prescriptions.Any(x => x.FinalizedAt.HasValue)) return (null, "A signed prescription cannot be overwritten. Submit a pharmacy amendment request instead.");
            foreach (var old in consultation.Prescriptions.ToArray()) _db.Prescriptions.Remove(old);
            var prescription = new Prescription
            {
                PrescriptionNumber = $"HH-RX-{DateTime.UtcNow:yyyyMMdd}-{Guid.NewGuid():N}"[..25].ToUpperInvariant(),
                Status = input.FinalizePrescription ? PrescriptionStatus.Pending : PrescriptionStatus.Draft,
                Version = 1,
                FinalizedAt = input.FinalizePrescription ? DateTime.UtcNow : null,
                FinalizedByUserId = input.FinalizePrescription ? actorUserId : null,
                Items = input.Prescriptions.Select(p => new PrescriptionItem
                {
                    Medicine = p.Medicine.Trim(), GenericName = p.GenericName?.Trim(), Strength = p.Strength?.Trim(), Dose = p.Dose.Trim(),
                    Frequency = p.Frequency.Trim(), Duration = p.Duration.Trim(), Quantity = p.Quantity, Route = p.Route?.Trim(),
                    FoodInstruction = p.FoodInstruction?.Trim(), Instructions = p.Instructions?.Trim()
                }).ToList()
            };
            consultation.Prescriptions.Add(prescription);
        }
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
        x.Prescriptions.SelectMany(p => p.Items).Select(i => new PrescriptionDto(i.Medicine, i.Dose, i.Frequency, i.Duration, i.GenericName, i.Strength, i.Quantity, i.Route, i.FoodInstruction, i.Instructions)).ToArray(),
        x.Prescriptions.OrderByDescending(p => p.Version).Select(p => p.PrescriptionNumber).FirstOrDefault(),
        x.Prescriptions.OrderByDescending(p => p.Version).Select(p => p.Status.ToString()).FirstOrDefault(),
        x.Prescriptions.Select(p => (int?)p.Version).FirstOrDefault());
}
