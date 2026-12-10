using System.Security.Claims;
using System.Text.Json;
using System.Text.Json.Nodes;
using HealthHub.Application.Settings;
using HealthHub.Domain.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace HealthHub.Controller;

[ApiController, Route("api/settings"), Authorize]
public sealed class SettingsController : ControllerBase
{
    private readonly ApplicationDbContext _db;
    private readonly PasswordHasher<UserAccount> _hasher = new();
    public SettingsController(ApplicationDbContext db) => _db = db;

    [HttpGet("profile")]
    public async Task<ActionResult<UserProfileDto>> GetProfile(CancellationToken ct)
    {
        var user = await _db.UserAccounts.AsNoTracking().SingleAsync(x => x.Id == CurrentUserId(), ct);
        return Ok(new UserProfileDto(user.UserName, user.DisplayName ?? user.UserName, user.AvatarDataUrl));
    }

    [HttpGet("me")]
    public async Task<ActionResult<UserSettingsDto>> GetMine(CancellationToken ct)
    {
        var userId = CurrentUserId();
        var settings = await _db.UserSettings.AsNoTracking().Where(x => x.UserId == userId).Select(x => x.SettingsJson).SingleOrDefaultAsync(ct) ?? "{}";
        return Ok(new UserSettingsDto(JsonDocument.Parse(settings).RootElement.Clone()));
    }

    [HttpPut("me")]
    public async Task<IActionResult> SaveMine(UpdateUserSettingsInput input, CancellationToken ct)
    {
        if (input.Settings.ValueKind != JsonValueKind.Object) return BadRequest(new ProblemDetails { Title = "Settings must be a JSON object.", Status = 400 });
        var userId = CurrentUserId();
        var settingsNode = JsonNode.Parse(input.Settings.GetRawText())!.AsObject();
        if (!User.IsInRole("Admin")) settingsNode.Remove("hospital");
        var json = settingsNode.ToJsonString();
        var current = await _db.UserSettings.SingleOrDefaultAsync(x => x.UserId == userId, ct);
        if (current is null) _db.UserSettings.Add(new UserSettings { UserId = userId, SettingsJson = json });
        else current.SettingsJson = json;
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpPut("profile")]
    public async Task<IActionResult> SaveProfile(UpdateProfileInput input, CancellationToken ct)
    {
        var user = await _db.UserAccounts.SingleAsync(x => x.Id == CurrentUserId(), ct);
        if (!string.IsNullOrWhiteSpace(input.NewPassword))
        {
            if (string.IsNullOrWhiteSpace(input.CurrentPassword) || _hasher.VerifyHashedPassword(user, user.PasswordHash, input.CurrentPassword) == PasswordVerificationResult.Failed)
                return BadRequest(new ProblemDetails { Title = "Current password is incorrect.", Status = 400 });
            user.PasswordHash = _hasher.HashPassword(user, input.NewPassword);
        }
        user.DisplayName = input.DisplayName.Trim();
        user.AvatarDataUrl = input.AvatarDataUrl;
        await _db.SaveChangesAsync(ct);
        return NoContent();
    }

    private long CurrentUserId() => long.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
}
