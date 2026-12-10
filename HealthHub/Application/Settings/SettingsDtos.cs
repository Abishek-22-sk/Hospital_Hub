using System.ComponentModel.DataAnnotations;
using System.Text.Json;

namespace HealthHub.Application.Settings;

public sealed record UserSettingsDto(JsonElement Settings);
public sealed record UserProfileDto(string UserName, string DisplayName, string? AvatarDataUrl);
public sealed class UpdateUserSettingsInput
{
    [Required] public JsonElement Settings { get; init; }
}
public sealed class UpdateProfileInput
{
    [Required, StringLength(100)] public string DisplayName { get; init; } = "";
    [StringLength(3_000_000)] public string? AvatarDataUrl { get; init; }
    public string? CurrentPassword { get; init; }
    [StringLength(200), MinLength(12)] public string? NewPassword { get; init; }
}
