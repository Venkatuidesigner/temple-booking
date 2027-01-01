using Microsoft.AspNetCore.Mvc;
using TempleBooking.Api.Models;
using TempleBooking.Api.Security;
using TempleBooking.Api.Services;

namespace TempleBooking.Api.Controllers;

[Route("api/admin/bookings")]
[Tags(Groups.Bookings)]
public class AdminBookingsController(BookingService bookings) : ApiController
{
    /// <summary>Booking list, newest first</summary>
    /// <param name="festivalId">Only this festival</param>
    /// <param name="date">Only this day</param>
    /// <param name="status">Only this status</param>
    [HttpGet]
    [StaffOnly(Area.Bookings, Area.Dashboard, Area.Reports)]
    public Task<List<Booking>> List(string? festivalId, DateOnly? date, BookingStatus? status) =>
        bookings.List(festivalId, date, status);

    /// <summary>Approve or reject a waiting booking</summary>
    [HttpPost("{bookingRef}/decision")]
    [StaffOnly(Area.Bookings)]
    public Task<Booking> Decide(string bookingRef, DecisionInput input) =>
        bookings.Decide(bookingRef, input.Approve);

    /// <summary>Cancel a booking, with a reason</summary>
    [HttpPost("{bookingRef}/cancel")]
    [StaffOnly(Area.Bookings)]
    public Task<Booking> Cancel(string bookingRef, CancelInput input) =>
        bookings.CancelByStaff(bookingRef, input.Reason);

    /// <summary>Allow a second entry</summary>
    [HttpPost("{bookingRef}/check-in-again")]
    [StaffOnly(Area.Bookings)]
    public async Task<Booking> CheckInAgain(string bookingRef, CheckInInput input) =>
        (await bookings.CheckIn(bookingRef, input.Actual, again: true)).ToModel();
}
