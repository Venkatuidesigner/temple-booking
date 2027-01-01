using Microsoft.AspNetCore.Mvc;
using TempleBooking.Api.Models;
using TempleBooking.Api.Security;
using TempleBooking.Api.Services;

namespace TempleBooking.Api.Controllers;

[Route("api/admin")]
[Tags(Groups.Settings)]
[StaffOnly(Area.Settings)]
public class SettingsController(SiteService site) : ApiController
{
    /// <summary>Change the booking rules</summary>
    [HttpPut("settings")]
    public Task<SiteSettings> ChangeSettings(SiteSettings input) => site.ChangeSettings(input);

    /// <summary>Change the temple details</summary>
    [HttpPut("temple")]
    public Task<Temple> ChangeTemple(Temple input) => site.ChangeTemple(input);
}
