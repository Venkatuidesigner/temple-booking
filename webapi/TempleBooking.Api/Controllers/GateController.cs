using Microsoft.AspNetCore.Mvc;
using TempleBooking.Api.Models;
using TempleBooking.Api.Security;
using TempleBooking.Api.Services;

namespace TempleBooking.Api.Controllers;

[Route("api/gate")]
[Tags(Groups.Gate)]
[StaffOnly(Area.Gate)]
public class GateController(GateService gate, BookingService bookings, FestivalService festivals) : ApiController
{
    /// <summary>Today's slots, counts and the last arrivals</summary>
    [HttpGet("today")]
    public Task<GateDay> Today() => gate.Today();

    /// <summary>Find by booking number, QR code or mobile number</summary>
    /// <remarks>The list is empty when nothing matches. Bookings for today come first.</remarks>
    [HttpPost("search")]
    public Task<List<GateBooking>> Search(GateSearchInput input) => gate.Search(input.Text);

    /// <summary>Check in, with the number of people who came</summary>
    /// <remarks>Refused for another day, and for a booking already checked in.</remarks>
    [HttpPost("bookings/{bookingRef}/check-in")]
    public async Task<GateBooking> CheckIn(string bookingRef, CheckInInput input) =>
        (await bookings.CheckIn(bookingRef, input.Actual, again: false)).ToGateModel();

    /// <summary>Add or take away walk-ins</summary>
    [HttpPost("slots/{id}/walk-ins")]
    public Task<SlotWithCount> WalkIns(string id, WalkInInput input) => festivals.AddWalkIns(id, input.Count);
}
