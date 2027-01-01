using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
using TempleBooking.Api.Data;

namespace TempleBooking.Api.Security;

/// <summary>Makes the token a staff member gets at sign-in.</summary>
public class TokenMaker
{
    public const string UserClaim = "sub";
    public const string VersionClaim = "ver";
    private const int ShortestKey = 32;
    private static readonly TimeSpan Lifetime = TimeSpan.FromHours(12);

    public SymmetricSecurityKey Key { get; }

    public TokenMaker(IConfiguration configuration, IHostEnvironment environment)
    {
        var secret = Encoding.UTF8.GetBytes(configuration["Jwt:Key"] ?? "");
        // During development a new key is made at each start, so no key has to be kept in the repository.
        if (secret.Length == 0 && environment.IsDevelopment())
            secret = RandomNumberGenerator.GetBytes(ShortestKey);
        if (secret.Length < ShortestKey)
            throw new InvalidOperationException(
                $"Set Jwt:Key to a secret text of at least {ShortestKey} letters.");
        Key = new SymmetricSecurityKey(secret);
    }

    public TokenValidationParameters Validation => new()
    {
        IssuerSigningKey = Key,
        ValidateIssuer = false,
        ValidateAudience = false,
        ValidAlgorithms = [SecurityAlgorithms.HmacSha256],
        ClockSkew = TimeSpan.FromMinutes(1),
    };

    /// <summary>The token holds only the id of the user and the version of their password.</summary>
    public (string Token, DateTimeOffset ExpiresAt) For(UserRow user)
    {
        var expiresAt = DateTimeOffset.UtcNow + Lifetime;
        var token = new JsonWebTokenHandler().CreateToken(new SecurityTokenDescriptor
        {
            Subject = new ClaimsIdentity(
            [
                new Claim(UserClaim, user.Id),
                new Claim(VersionClaim, user.TokenVersion.ToString()),
            ]),
            Expires = expiresAt.UtcDateTime,
            SigningCredentials = new SigningCredentials(Key, SecurityAlgorithms.HmacSha256),
        });
        return (token, expiresAt);
    }
}
