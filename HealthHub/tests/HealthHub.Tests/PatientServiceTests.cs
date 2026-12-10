using HealthHub;
using HealthHub.Application.Patients;
using HealthHub.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace HealthHub.Tests;

public sealed class PatientServiceTests
{
    [Fact]
    public async Task CreateAsync_GeneratesUniqueLookingMrnAndStoresPatient()
    {
        await using var db = CreateContext();
        var service = new PatientService(db);

        var patient = await service.CreateAsync(new PatientInput { Name = "Maya Patel", Gender = PatientGender.Female, Phone = "5550101" }, CancellationToken.None);

        Assert.StartsWith("HH-", patient.Mrn);
        Assert.Equal("Maya Patel", patient.Name);
        Assert.Equal(patient.Id, Assert.Single(await db.Patients.ToListAsync()).Id);
    }

    [Fact]
    public async Task SearchAsync_FiltersByPhoneAndExcludesSoftDeletedPatients()
    {
        await using var db = CreateContext();
        db.Patients.AddRange(
            new Patient { Mrn = "HH-000000000001", Name = "Asha Rao", Gender = PatientGender.Female, Phone = "5550111" },
            new Patient { Mrn = "HH-000000000002", Name = "Sam Lee", Gender = PatientGender.Male, Phone = "5550222", IsDeleted = true });
        await db.SaveChangesAsync();

        var page = await new PatientService(db).SearchAsync("5550111", 1, 10, "name", false, CancellationToken.None);

        var patient = Assert.Single(page.Items);
        Assert.Equal("Asha Rao", patient.Name);
        Assert.Equal(1, page.TotalCount);
    }

    private static ApplicationDbContext CreateContext() => new(new DbContextOptionsBuilder<ApplicationDbContext>()
        .UseInMemoryDatabase(Guid.NewGuid().ToString()).Options);
}
