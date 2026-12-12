using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using HealthHub.Application.Auth;

namespace HealthHub.Controller;

public sealed record RevenuePoint(DateOnly Date, decimal Amount);
public sealed record CountByName(string Name, int Count);
public sealed record HospitalReport(DateTime From, DateTime To, IReadOnlyCollection<RevenuePoint> DailyRevenue,
    IReadOnlyCollection<CountByName> DoctorAppointments, IReadOnlyCollection<CountByName> DepartmentAppointments);

[ApiController, Route("api/reports"), Authorize(Policy = PermissionCatalog.ReportsRead)]
public sealed class ReportsController : ControllerBase
{
    private readonly ApplicationDbContext _db;
    public ReportsController(ApplicationDbContext db) => _db = db;

    [HttpGet]
    public async Task<ActionResult<HospitalReport>> Get([FromQuery] DateTime? from, [FromQuery] DateTime? to, CancellationToken ct)
    {
        var end = (to ?? DateTime.UtcNow.Date.AddDays(1)).ToUniversalTime();
        var start = (from ?? end.AddDays(-30)).ToUniversalTime();
        if (end <= start) return BadRequest(new ProblemDetails { Title = "End date must be after start date.", Status = 400 });
        var revenueRows = await _db.Payments.AsNoTracking().Where(payment => payment.PaidAt >= start && payment.PaidAt < end)
            .GroupBy(payment => payment.PaidAt.Date).Select(group => new { Date = group.Key, Amount = group.Sum(payment => payment.Amount) }).ToArrayAsync(ct);
        var daily = revenueRows.Select(row => new RevenuePoint(DateOnly.FromDateTime(row.Date), row.Amount)).OrderBy(row => row.Date).ToArray();
        var doctorRows = await (
            from appointment in _db.Appointments.AsNoTracking()
            join doctor in _db.Doctors.AsNoTracking() on appointment.DoctorId equals doctor.Id
            where appointment.StartsAt >= start && appointment.StartsAt < end
            group appointment by new { doctor.Id, doctor.Name } into doctorGroup
            orderby doctorGroup.Count() descending
            select new CountByName(doctorGroup.Key.Name, doctorGroup.Count()))
            .ToArrayAsync(ct);
        var departmentRows = await (
            from appointment in _db.Appointments.AsNoTracking()
            join doctor in _db.Doctors.AsNoTracking() on appointment.DoctorId equals doctor.Id
            join department in _db.Departments.AsNoTracking() on doctor.DepartmentId equals department.Id
            where appointment.StartsAt >= start && appointment.StartsAt < end
            group appointment by new { department.Id, department.Name } into departmentGroup
            orderby departmentGroup.Count() descending
            select new CountByName(departmentGroup.Key.Name, departmentGroup.Count()))
            .ToArrayAsync(ct);
        return Ok(new HospitalReport(start, end, daily, doctorRows, departmentRows));
    }
}
