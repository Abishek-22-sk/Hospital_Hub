using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using HealthHub.Domain.Entities;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

namespace HealthHub.Application.Auth;

public sealed class AuthService
{
    private readonly ApplicationDbContext _db;
    private readonly IConfiguration _configuration;
    private readonly PasswordHasher<UserAccount> _passwordHasher = new();

    public AuthService(ApplicationDbContext db, IConfiguration configuration)
    {
        _db = db;
        _configuration = configuration;
    }

    public async Task<AuthResponse?> LoginAsync(LoginRequest request, CancellationToken cancellationToken)
    {
        var user = await _db.UserAccounts.Include(x => x.UserRoles).ThenInclude(x => x.Role)
            .SingleOrDefaultAsync(x => x.UserName == request.UserName && x.IsActive, cancellationToken);
        if (user is null || _passwordHasher.VerifyHashedPassword(user, user.PasswordHash, request.Password) == PasswordVerificationResult.Failed)
            return null;
        return await IssueTokensAsync(user, cancellationToken);
    }

    public async Task<AuthResponse?> RefreshAsync(string refreshToken, CancellationToken cancellationToken)
    {
        var tokenHash = Hash(refreshToken);
        var user = await _db.UserAccounts.Include(x => x.UserRoles).ThenInclude(x => x.Role)
            .SingleOrDefaultAsync(x => x.RefreshToken == tokenHash && x.IsActive && x.RefreshTokenExpiresAt > DateTime.UtcNow, cancellationToken);
        return user is null ? null : await IssueTokensAsync(user, cancellationToken);
    }

    public async Task RevokeAsync(long userId, CancellationToken cancellationToken)
    {
        var user = await _db.UserAccounts.SingleOrDefaultAsync(x => x.Id == userId, cancellationToken);
        if (user is null) return;
        user.RefreshToken = null;
        user.RefreshTokenExpiresAt = null;
        await _db.SaveChangesAsync(cancellationToken);
    }

    private async Task<AuthResponse> IssueTokensAsync(UserAccount user, CancellationToken cancellationToken)
    {
        var roles = user.UserRoles.Select(x => x.Role.Name).ToArray();
        var permissions = await _db.RolePermissions.Where(item => roles.Contains(item.Role.Name)).Select(item => item.Permission).Distinct().ToArrayAsync(cancellationToken);
        var expiresIn = int.TryParse(_configuration["JwtConfig:TokenValidationMins"], out var minutes) ? minutes : 30;
        var expiresAt = DateTime.UtcNow.AddMinutes(expiresIn);
        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new(ClaimTypes.Name, user.UserName),
            new(JwtRegisteredClaimNames.Email, user.Email)
        };
        claims.AddRange(roles.Select(role => new Claim(ClaimTypes.Role, role)));
        claims.AddRange(permissions.Select(permission => new Claim("permission", permission)));

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(RequireSetting("JwtConfig:Key")));
        var signingCredentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
        var token = new JwtSecurityToken(
            issuer: _configuration["JwtConfig:Issuer"],
            audience: _configuration["JwtConfig:Audience"],
            claims: claims,
            expires: expiresAt,
            signingCredentials: signingCredentials);
        var refreshToken = Convert.ToBase64String(RandomNumberGenerator.GetBytes(64));
        user.RefreshToken = Hash(refreshToken);
        user.RefreshTokenExpiresAt = DateTime.UtcNow.AddDays(14);
        await _db.SaveChangesAsync(cancellationToken);

        return new AuthResponse(user.UserName, roles, permissions, new JwtSecurityTokenHandler().WriteToken(token), refreshToken, expiresIn * 60);
    }

    private string RequireSetting(string key) => _configuration[key] is { Length: >= 32 } value
        ? value
        : throw new InvalidOperationException($"Set {key} to a secret of at least 32 characters using user-secrets or environment variables.");

    private static string Hash(string token) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));
}
