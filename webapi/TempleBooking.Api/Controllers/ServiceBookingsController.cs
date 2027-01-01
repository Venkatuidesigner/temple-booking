using Microsoft.AspNetCore.Mvc;
using TempleBooking.Api.Models;
using TempleBooking.Api.Services;

namespace TempleBooking.Api.Controllers;

[Route("api/service-bookings")]
[Tags(Groups.Public)]
public class ServiceBookingsController(ServiceBookingService services) : ApiController
{
    /// <summary>Book a pooja or service</summary>
    [HttpPost]
    [ProducesResponseType<ServiceBooking>(StatusCodes.Status201Created)]
    public async Task<IActionResult> Book(ServiceBookingInput input) => New(await services.Book(input));
}
