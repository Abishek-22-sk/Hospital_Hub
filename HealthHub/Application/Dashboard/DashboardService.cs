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

    private sealed record SummaryRow(int AppointmentsToday, int TotalPatients, int PendingBills, decimal RevenueToday);

    public async Task<DashboardDto> GetAsync(CancellationToken ct)
    {
        var today = DateTime.UtcNow.Date;
        var tomorrow = today.AddDays(1);
        var start = today.AddDays(-6);

        int appointmentsToday;
        int patients;
        int pending;
        decimal revenue;

        if (_db.Database.ProviderName == "Npgsql.EntityFrameworkCore.PostgreSQL")
        {
            var summary = await _db.Database.SqlQuery<SummaryRow>($"""
                SELECT
                    (SELECT count(*)::int FROM appointments WHERE NOT is_deleted AND starts_at >= {today} AND starts_at < {tomorrow}) AS "AppointmentsToday",
                    (SELECT count(*)::int FROM patients WHERE NOT is_deleted) AS "TotalPatients",
                    (SELECT count(*)::int FROM invoices WHERE NOT is_deleted AND status <> {(int)InvoiceStatus.Paid}) AS "PendingBills",
                    (SELECT COALESCE(sum(amount), 0.0) FROM payments WHERE NOT is_deleted AND paid_at >= {today} AND paid_at < {tomorrow}) AS "RevenueToday"
                """).SingleAsync(ct);
            appointmentsToday = summary.AppointmentsToday;
            patients = summary.TotalPatients;
            pending = summary.PendingBills;
            revenue = summary.RevenueToday;
        }
        else
        {
            appointmentsToday = await _db.Appointments.CountAsync(x => x.StartsAt >= today && x.StartsAt < tomorrow, ct);
            patients = await _db.Patients.CountAsync(ct);
            pending = await _db.Invoices.CountAsync(x => x.Status != InvoiceStatus.Paid, ct);
            revenue = await _db.Payments.Where(x => x.PaidAt >= today && x.PaidAt < tomorrow).SumAsync(x => (decimal?)x.Amount, ct) ?? 0m;
        }

        var grouped = await _db.Appointments.Where(x => x.StartsAt >= start && x.StartsAt < tomorrow)
            .GroupBy(x => x.StartsAt.Date).Select(group => new { Date = group.Key, Count = group.Count() }).ToListAsync(ct);
        var counts = Enumerable.Range(0, 7).Select(offset =>
        {
            var date = DateOnly.FromDateTime(start.AddDays(offset));
            var count = grouped.FirstOrDefault(x => DateOnly.FromDateTime(x.Date) == date)?.Count ?? 0;
            return new DailyAppointmentCount(date, count);
        }).ToArray();
        var recent = await _db.Appointments.AsNoTracking()
            .OrderByDescending(x => x.StartsAt).Take(5)
            .Select(x => new RecentAppointmentDto(x.Id, x.Patient.Name, x.Doctor.Name, x.StartsAt, x.Status)).ToArrayAsync(ct);
        return new DashboardDto(appointmentsToday, patients, pending, revenue, counts, recent);
    }
}
