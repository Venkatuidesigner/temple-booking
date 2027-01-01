using Microsoft.AspNetCore.Mvc;
using TempleBooking.Api.Models;
using TempleBooking.Api.Security;
using TempleBooking.Api.Services;

namespace TempleBooking.Api.Controllers;

[Route("api/admin/slots")]
[Tags(Groups.Festivals)]
public class SlotsController(FestivalService festivals) : ApiController
{
    /// <summary>All slots, with the people booked</summary>
    [HttpGet]
    [StaffOnly(Area.Dashboard, Area.Festivals, Area.Slots, Area.Bookings, Area.Reports)]
    public Task<List<SlotWithCount>> List() => festivals.Slots(publishedOnly: false);

    /// <summary>Add a slot</summary>
    [HttpPost]
    [StaffOnly(Area.Slots)]
    [ProducesResponseType<SlotWithCount>(StatusCodes.Status201Created)]
    public async Task<IActionResult> Add(NewSlotInput input) => New(await festivals.AddSlot(input));

    /// <summary>Change the time, capacity or walk-in quota</summary>
    [HttpPut("{id}")]
    [StaffOnly(Area.Slots)]
    public Task<SlotWithCount> Change(string id, SlotInput input) => festivals.ChangeSlot(id, input);

    /// <summary>Close or reopen a slot</summary>
    [HttpPatch("{id}/open")]
    [StaffOnly(Area.Slots)]
    public Task<SlotWithCount> SetOpen(string id, OpenInput input) => festivals.SetSlotOpen(id, input.Open);
}
