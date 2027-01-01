using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using TempleBooking.Api.Models;
using TempleBooking.Api.Security;
using TempleBooking.Api.Services;

namespace TempleBooking.Api.Controllers;

/// <summary>What devotees do. Numbers travel in the body, so they do not end up in server logs.</summary>
[Route("api/bookings")]
[Tags(Groups.Public)]
public class BookingsController(BookingService bookings, OneTimeCodes codes) : ApiController
{
    /// <summary>Book a visit</summary>
    [HttpPost]
    [ProducesResponseType<Booking>(StatusCodes.Status201Created)]
    public async Task<IActionResult> Book(BookingInput input) => New(await bookings.Book(input));

    /// <summary>Find one booking</summary>
    [HttpPost("find")]
    [EnableRateLimiting(Limits.Lookup)]
    public async Task<Booking> Find(BookingLookup input) =>
        (await bookings.FindMine(input.Ref, input.Mobile)).ToModel();

    /// <summary>Move my booking to another time</summary>
    [HttpPost("change-time")]
    [EnableRateLimiting(Limits.Lookup)]
    public Task<Booking> ChangeTime(ChangeTimeInput input) => bookings.ChangeTime(input);

    /// <summary>Cancel my booking</summary>
    [HttpPost("cancel")]
    [EnableRateLimiting(Limits.Lookup)]
    public Task<Booking> Cancel(BookingLookup input) => bookings.CancelMine(input);

    /// <summary>Send a one-time code by SMS</summary>
    /// <remarks>The answer is the same whether or not the number has bookings.</remarks>
    [HttpPost("send-code")]
    [EnableRateLimiting(Limits.Lookup)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> SendCode(SendCodeInput input)
    {
        await codes.Send(input.Mobile);
        return NoContent();
    }

    /// <summary>List the bookings of a mobile number, with the code</summary>
    [HttpPost("find-by-code")]
    [EnableRateLimiting(Limits.Lookup)]
    public async Task<List<Booking>> FindByCode(CodeLookup input)
    {
        await codes.Use(input.Mobile, input.Code);
        return await bookings.ListForMobile(input.Mobile);
    }
}
