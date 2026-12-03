namespace FreakyFashion.Api.Services;

/// <summary>Settings from the "Jwt" section of appsettings.json.</summary>
public class JwtOptions
{
    public const string SectionName = "Jwt";

    public string Issuer { get; set; } = string.Empty;
    public string Audience { get; set; } = string.Empty;

    /// <summary>Secret used to sign tokens (HMAC-SHA256). Must be at least 32 characters.</summary>
    public string Key { get; set; } = string.Empty;

    public int ExpiresInMinutes { get; set; } = 60;
}
