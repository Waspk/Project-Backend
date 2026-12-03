using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace FreakyFashion.Api.Dtos;

public class LoginRequestDto
{
    [Required]
    public string Username { get; set; } = string.Empty;

    [Required]
    public string Password { get; set; } = string.Empty;
}

public record TokenResponseDto(
    [property: JsonPropertyName("access_token")] string AccessToken,
    [property: JsonPropertyName("token_type")] string TokenType,
    [property: JsonPropertyName("expires_in")] int ExpiresIn);

public record ErrorResponseDto(
    [property: JsonPropertyName("error")] string Error);
