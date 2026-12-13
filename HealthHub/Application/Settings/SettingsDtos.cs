using System.ComponentModel.DataAnnotations;
using System.Text.Json;

namespace HealthHub.Application.Settings;

public sealed record UserSettingsDto(JsonElement Settings);
public sealed record UserProfileDto(string UserName, string DisplayName, string? AvatarDataUrl);
public sealed class UpdateUserSettingsInput
{
    [Required] public JsonElement Settings { get; init; }
}
public sealed class UpdateProfileInput : IValidatableObject
{
    [Required, StringLength(100)] public string DisplayName { get; init; } = "";
    [StringLength(3_000_000)] public string? AvatarDataUrl { get; init; }
    public string? CurrentPassword { get; init; }
    [StringLength(200)] public string? NewPassword { get; init; }

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (!string.IsNullOrEmpty(NewPassword) && (string.IsNullOrWhiteSpace(NewPassword) || NewPassword.Length < 12))
        {
            yield return new ValidationResult(
                "New password must be at least 12 non-whitespace characters.",
                [nameof(NewPassword)]);
        }
    }
}
