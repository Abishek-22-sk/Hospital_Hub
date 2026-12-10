using HealthHub.Application.Appointments;
using HealthHub.Application.Validation;
using HealthHub;
using HealthHub.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;

namespace HealthHub.Tests;

public sealed class AppointmentInputValidatorTests
{
    private readonly AppointmentInputValidator _validator = new();

    [Fact]
    public void RejectsMissingPatientAndDoctor()
    {
        var result = _validator.Validate(new AppointmentInput { StartsAt = DateTime.UtcNow.AddDays(1), EndsAt = DateTime.UtcNow.AddDays(1).AddHours(1) });
        Assert.Contains(result.Errors, error => error.PropertyName == "PatientId");
        Assert.Contains(result.Errors, error => error.PropertyName == "DoctorId");
    }

    [Fact]
    public void RejectsEndAtOrBeforeStart()
    {
        var start = DateTime.UtcNow.AddDays(1);
        var result = _validator.Validate(new AppointmentInput { PatientId = 1, DoctorId = 1, StartsAt = start, EndsAt = start });
        Assert.Contains(result.Errors, error => error.PropertyName == "EndsAt");
    }

    [Fact]
    public void RejectsPastStart()
    {
        var result = _validator.Validate(new AppointmentInput { PatientId = 1, DoctorId = 1, StartsAt = DateTime.UtcNow.AddDays(-1), EndsAt = DateTime.UtcNow.AddDays(-1).AddHours(1) });
        Assert.Contains(result.Errors, error => error.PropertyName == "StartsAt");
    }

    [Fact]
    public void AcceptsCompleteFutureAppointment()
    {
        var start = DateTime.UtcNow.AddDays(1);
        var result = _validator.Validate(new AppointmentInput { PatientId = 1, DoctorId = 2, StartsAt = start, EndsAt = start.AddHours(1) });
        Assert.True(result.IsValid);
    }

    [Fact]
    public async Task CreateAsyncRejectsOverlappingAppointmentsForSameDoctor()
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>().UseInMemoryDatabase(Guid.NewGuid().ToString())
            .ConfigureWarnings(warnings => warnings.Ignore(InMemoryEventId.TransactionIgnoredWarning)).Options;
        await using var db = new ApplicationDbContext(options);
        db.Patients.Add(new Patient { Id = 1, Mrn = "HH-TEST-0001", Name = "Test Patient", Gender = PatientGender.Female, Phone = "123456" });
        db.Doctors.Add(new Doctor { Id = 2, Name = "Test Doctor", Specialization = "General", DepartmentId = 3 });
        var start = DateTime.UtcNow.AddDays(1);
        db.Appointments.Add(new Appointment { PatientId = 1, DoctorId = 2, StartsAt = start, EndsAt = start.AddHours(1), Status = AppointmentStatus.Scheduled });
        await db.SaveChangesAsync();

        var result = await new AppointmentService(db).CreateAsync(new AppointmentInput { PatientId = 1, DoctorId = 2, StartsAt = start.AddMinutes(30), EndsAt = start.AddHours(2) }, CancellationToken.None);

        Assert.Null(result.Appointment);
        Assert.Contains("already has", result.Error);
    }
}
