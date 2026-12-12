using System.ComponentModel.DataAnnotations;

namespace HealthHub.Application.Auth;

public sealed class LoginRequest
{
    [Required, StringLength(100)] public string UserName { get; init; } = "";
    [Required, StringLength(200, MinimumLength = 8)] public string Password { get; init; } = "";
}

public sealed class RefreshRequest
{
    [Required] public string RefreshToken { get; init; } = "";
}

public sealed record AuthResponse(string UserName, IReadOnlyCollection<string> Roles, IReadOnlyCollection<string> Permissions,
    string AccessToken, string RefreshToken, int ExpiresInSeconds);
