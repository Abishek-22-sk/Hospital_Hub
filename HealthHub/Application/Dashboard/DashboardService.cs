using HealthHub.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace HealthHub.Application.Dashboard;

public sealed record DailyAppointmentCount(DateOnly Date, int Count);
public sealed record RecentAppointmentDto(long Id, string PatientName, string DoctorName, DateTime StartsAt, AppointmentStatus Status);
public sealed record DashboardDto(int AppointmentsToday, int TotalPatients, int PendingBills, decimal RevenueToday,
    IReadOnlyCollection<DailyAppointmentCount> AppointmentsLastSevenDays, IReadOnlyCollection<RecentAppointmentDto> RecentAppointments);

public sealed class DashboardService
{
    private readonly ApplicationDbContext _db;
    public DashboardService(ApplicationDbContext db) => _db = db;

    public async Task<DashboardDto> GetAsync(CancellationToken ct)
    {
        var today = DateTime.UtcNow.Date;
        var tomorrow = today.AddDays(1);
        var appointmentsToday = await _db.Appointments.CountAsync(x => x.StartsAt >= today && x.StartsAt < tomorrow, ct);
        var patients = await _db.Patients.CountAsync(ct);
        var pending = await _db.Invoices.CountAsync(x => x.Status != InvoiceStatus.Paid, ct);
        var revenue = await _db.Payments.Where(x => x.PaidAt >= today && x.PaidAt < tomorrow).SumAsync(x => (decimal?)x.Amount, ct) ?? 0m;
        var start = today.AddDays(-6);
        var grouped = await _db.Appointments.Where(x => x.StartsAt >= start && x.StartsAt < tomorrow)
            .GroupBy(x => x.StartsAt.Date).Select(group => new { Date = group.Key, Count = group.Count() }).ToListAsync(ct);
        var counts = Enumerable.Range(0, 7).Select(offset =>
        {
            var date = DateOnly.FromDateTime(start.AddDays(offset));
            var count = grouped.FirstOrDefault(x => DateOnly.FromDateTime(x.Date) == date)?.Count ?? 0;
            return new DailyAppointmentCount(date, count);
        }).ToArray();
        var recent = await _db.Appointments.AsNoTracking().Include(x => x.Patient).Include(x => x.Doctor)
            .OrderByDescending(x => x.StartsAt).Take(5)
            .Select(x => new RecentAppointmentDto(x.Id, x.Patient.Name, x.Doctor.Name, x.StartsAt, x.Status)).ToArrayAsync(ct);
        return new DashboardDto(appointmentsToday, patients, pending, revenue, counts, recent);
    }
}
