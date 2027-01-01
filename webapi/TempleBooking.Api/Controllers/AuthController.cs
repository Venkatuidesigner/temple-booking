using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using TempleBooking.Api.Models;
using TempleBooking.Api.Security;
using TempleBooking.Api.Services;

namespace TempleBooking.Api.Controllers;

[Route("api/auth")]
[Tags(Groups.Account)]
public class AuthController(StaffService staffService, CurrentStaff staff, TokenMaker tokens) : ApiController
{
    /// <summary>Sign in</summary>
    /// <remarks>Copy the token from the answer, press Authorize at the top of this page and paste it there.</remarks>
    [HttpPost("sign-in")]
    [EnableRateLimiting(Limits.SignIn)]
    public async Task<Models.SignInResult> SignIn(SignInInput input)
    {
        var user = await staffService.SignIn(input);
        var (token, expiresAt) = tokens.For(user);
        return new Models.SignInResult(token, expiresAt, user.ToModel(), user.Role!.ToModel());
    }

    /// <summary>Who is signed in, and their role now</summary>
    [HttpGet("me")]
    [StaffOnly]
    public SignedInUser Me() => new(staff.User!.ToModel(), staff.User!.Role!.ToModel());

    /// <summary>Change my password</summary>
    /// <remarks>Older tokens stop working, so sign in again afterwards.</remarks>
    [HttpPost("change-password")]
    [StaffOnly]
    [EnableRateLimiting(Limits.SignIn)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> ChangePassword(ChangePasswordInput input)
    {
        await staffService.ChangeMyPassword(input);
        return NoContent();
    }
}
