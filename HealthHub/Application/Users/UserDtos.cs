using System.ComponentModel.DataAnnotations;

namespace HealthHub.Application.Users;

public sealed class CreateUserInput
{
    [Required, StringLength(100)] public string UserName { get; init; } = "";
    [Required, EmailAddress, StringLength(254)] public string Email { get; init; } = "";
    [Required, MinLength(12), StringLength(200)] public string Password { get; init; } = "";
    [Required] public string Role { get; init; } = "";
}
public sealed record UserDto(long Id, string UserName, string Email, bool IsActive, IReadOnlyCollection<string> Roles);
