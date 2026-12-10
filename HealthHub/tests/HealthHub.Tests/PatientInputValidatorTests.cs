using HealthHub.Application.Patients;
using HealthHub.Application.Validation;
using HealthHub.Domain.Entities;

namespace HealthHub.Tests;

public sealed class PatientInputValidatorTests
{
    private readonly PatientInputValidator _validator = new();

    [Theory]
    [InlineData(PatientGender.Male)]
    [InlineData(PatientGender.Female)]
    [InlineData(PatientGender.Transgender)]
    public void Gender_AcceptsOnlySupportedValues(PatientGender gender)
    {
        var result = _validator.Validate(new PatientInput { Name = "Ari Shah", Gender = gender, Phone = "5550101" });
        Assert.DoesNotContain(result.Errors, error => error.PropertyName == nameof(PatientInput.Gender));
    }

    [Fact]
    public void Gender_IsRequired()
    {
        var result = _validator.Validate(new PatientInput { Name = "Ari Shah", Gender = null, Phone = "5550101" });
        Assert.Contains(result.Errors, error => error.PropertyName == nameof(PatientInput.Gender));
    }
}
