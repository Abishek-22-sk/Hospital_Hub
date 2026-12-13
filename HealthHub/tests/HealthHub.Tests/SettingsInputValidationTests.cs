using System.ComponentModel.DataAnnotations;
using HealthHub.Application.Settings;

namespace HealthHub.Tests;

public sealed class SettingsInputValidationTests
{
    private static List<ValidationResult> Validate(UpdateProfileInput input)
    {
        var results = new List<ValidationResult>();
        Validator.TryValidateObject(input, new ValidationContext(input), results, validateAllProperties: true);
        return results;
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    public void UpdateProfile_AllowsAvatarSaveWithoutNewPassword(string? newPassword)
    {
        var input = new UpdateProfileInput
        {
            DisplayName = "Dr. Asha",
            AvatarDataUrl = "data:image/png;base64,iVBORw0KGgo=",
            CurrentPassword = "",
            NewPassword = newPassword
        };

        var results = Validate(input);
        Assert.Empty(results);
    }

    [Theory]
    [InlineData("short")]
    [InlineData("           ")]
    public void UpdateProfile_RejectsInvalidNonEmptyNewPassword(string newPassword)
    {
        var input = new UpdateProfileInput
        {
            DisplayName = "Dr. Asha",
            NewPassword = newPassword
        };

        var results = Validate(input);
        Assert.Contains(results, r => r.MemberNames.Contains(nameof(UpdateProfileInput.NewPassword)));
    }
}
