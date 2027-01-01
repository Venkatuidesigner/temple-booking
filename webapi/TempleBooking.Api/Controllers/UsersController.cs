using Microsoft.AspNetCore.Mvc;
using TempleBooking.Api.Models;
using TempleBooking.Api.Security;
using TempleBooking.Api.Services;

namespace TempleBooking.Api.Controllers;

[Route("api/admin/users")]
[Tags(Groups.Settings)]
public class UsersController(StaffService staffService) : ApiController
{
    /// <summary>All staff users</summary>
    [HttpGet]
    [StaffOnly(Area.Users, Area.Roles)]
    public Task<List<User>> List() => staffService.Users();

    /// <summary>Add a user</summary>
    /// <remarks>You can give only a role that opens less than your own.</remarks>
    [HttpPost]
    [StaffOnly(Area.Users)]
    [ProducesResponseType<User>(StatusCodes.Status201Created)]
    public async Task<IActionResult> Add(UserInput input) => New(await staffService.AddUser(input));

    /// <summary>Change a user, or switch them on or off</summary>
    /// <remarks>Nobody can switch off their own account or change their own role.</remarks>
    [HttpPut("{id}")]
    [StaffOnly(Area.Users)]
    public Task<User> Change(string id, UserInput input) => staffService.ChangeUser(id, input);
}
