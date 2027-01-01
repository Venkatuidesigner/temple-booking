using Microsoft.AspNetCore.Mvc;
using TempleBooking.Api.Models;
using TempleBooking.Api.Security;
using TempleBooking.Api.Services;

namespace TempleBooking.Api.Controllers;

[Route("api/admin/festivals")]
[Tags(Groups.Festivals)]
public class FestivalsController(FestivalService festivals) : ApiController
{
    /// <summary>All festivals, drafts too</summary>
    [HttpGet]
    [StaffOnly(Area.Dashboard, Area.Festivals, Area.Slots, Area.Bookings, Area.Reports, Area.Pictures)]
    public Task<List<Festival>> List() => festivals.Festivals(publishedOnly: false);

    /// <summary>Add a festival</summary>
    [HttpPost]
    [StaffOnly(Area.Festivals)]
    [ProducesResponseType<Festival>(StatusCodes.Status201Created)]
    public async Task<IActionResult> Add(FestivalInput input) => New(await festivals.Add(input));

    /// <summary>Change a festival</summary>
    /// <remarks>A date with active bookings cannot be taken out. Close it instead.</remarks>
    [HttpPut("{id}")]
    [StaffOnly(Area.Festivals)]
    public Task<Festival> Change(string id, FestivalInput input) => festivals.Change(id, input);

    /// <summary>Open or close booking for one day</summary>
    [HttpPatch("{id}/dates/{date}")]
    [StaffOnly(Area.Slots)]
    public Task<Festival> SetDayOpen(string id, DateOnly date, OpenInput input) =>
        festivals.SetDayOpen(id, date, input.Open);

    /// <summary>Close the day at once and publish an urgent notice</summary>
    [HttpPost("{id}/dates/{date}/emergency-stop")]
    [StaffOnly(Area.Slots)]
    public Task<StopResult> EmergencyStop(string id, DateOnly date, StopInput input) =>
        festivals.EmergencyStop(id, date, input.Text);
}
