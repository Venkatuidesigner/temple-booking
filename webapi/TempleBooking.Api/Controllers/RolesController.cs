using Microsoft.AspNetCore.Mvc;
using TempleBooking.Api.Models;
using TempleBooking.Api.Security;
using TempleBooking.Api.Services;

namespace TempleBooking.Api.Controllers;

[Route("api/admin/roles")]
[Tags(Groups.Settings)]
public class RolesController(StaffService staffService) : ApiController
{
    /// <summary>Custom roles</summary>
    [HttpGet]
    [StaffOnly(Area.Users, Area.Roles)]
    public Task<List<Role>> List() => staffService.CustomRoles();

    /// <summary>Add a custom role</summary>
    [HttpPost]
    [StaffOnly(Area.Roles)]
    [ProducesResponseType<Role>(StatusCodes.Status201Created)]
    public async Task<IActionResult> Add(RoleInput input) => New(await staffService.AddRole(input));

    /// <summary>Change a custom role</summary>
    [HttpPut("{id}")]
    [StaffOnly(Area.Roles)]
    public Task<Role> Change(string id, RoleInput input) => staffService.ChangeRole(id, input);

    /// <summary>Remove a custom role that nobody has</summary>
    [HttpDelete("{id}")]
    [StaffOnly(Area.Roles)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Remove(string id)
    {
        await staffService.RemoveRole(id);
        return NoContent();
    }
}
