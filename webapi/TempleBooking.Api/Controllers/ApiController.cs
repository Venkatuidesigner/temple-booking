using Microsoft.AspNetCore.Mvc;

namespace TempleBooking.Api.Controllers;

[ApiController]
[Produces("application/json")]
public abstract class ApiController : ControllerBase
{
    /// <summary>The answer for something new.</summary>
    protected ObjectResult New(object saved) => StatusCode(StatusCodes.Status201Created, saved);
}

/// <summary>The groups in Swagger, in the order they are shown.</summary>
public static class Groups
{
    public const string Public = "1. Public website";
    public const string Account = "2. Staff account";
    public const string Festivals = "3. Festivals and slots";
    public const string Bookings = "4. Bookings";
    public const string Gate = "5. Gate";
    public const string Content = "6. Pictures, announcements and services";
    public const string Settings = "7. Settings, users and roles";
}
