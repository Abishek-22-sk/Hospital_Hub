using HealthHub;
using HealthHub.Application.Workflows;
using HealthHub.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace HealthHub.Tests;

public sealed class WorkflowServiceTests
{
    [Fact]
    public async Task RecordVitalsAsync_OnlyAllowsAssignedNurseOrAdmin()
    {
        await using var db = new ApplicationDbContext(new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString()).Options);
        db.Appointments.Add(new Appointment { AssignedNurseUserId = 17, Status = AppointmentStatus.CheckedIn });
        await db.SaveChangesAsync();
        var service = new WorkflowService(db);

        var unauthorized = await service.RecordVitalsAsync(new NurseVitalsInput { AppointmentId = 1, PulseBpm = 78 }, 23, false, CancellationToken.None);
        var allowed = await service.RecordVitalsAsync(new NurseVitalsInput { AppointmentId = 1, PulseBpm = 78 }, 17, false, CancellationToken.None);

        Assert.Null(unauthorized);
        Assert.NotNull(allowed);
        Assert.Equal(78, allowed.PulseBpm);
    }
}
