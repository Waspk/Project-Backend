using FreakyFashion.Api.Data;
using FreakyFashion.Api.Dtos;
using FreakyFashion.Api.Entities;
using FreakyFashion.Api.Services;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FreakyFashion.Api.Controllers;

[ApiController]
[Route("api/auth")]
[Produces("application/json")]
public class AuthController(AppDbContext db, TokenService tokenService) : ControllerBase
{
    private static readonly PasswordHasher<User> PasswordHasher = new();

    /// <summary>Logs in and returns a JWT. Send it in the Authorization header as "Bearer" followed by the token.</summary>
    [HttpPost("login")]
    [Consumes("application/json")]
    [ProducesResponseType<TokenResponseDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ErrorResponseDto>(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<TokenResponseDto>> Login(LoginRequestDto request)
    {
        var user = await db.Users.FirstOrDefaultAsync(u => u.Username == request.Username);
        var passwordIsValid = user is not null &&
            PasswordHasher.VerifyHashedPassword(user, user.PasswordHash, request.Password)
                != PasswordVerificationResult.Failed;

        // Same answer for "unknown user" and "wrong password", so the API doesn't reveal which usernames exist.
        if (!passwordIsValid)
            return Unauthorized(new ErrorResponseDto("Invalid username or password."));

        return Ok(tokenService.CreateToken(user!));
    }
}
