using Microsoft.AspNetCore.Mvc;
using TempleBooking.Api.Models;
using TempleBooking.Api.Security;
using TempleBooking.Api.Services;

namespace TempleBooking.Api.Controllers;

[Route("api/admin")]
[Tags(Groups.Content)]
[StaffOnly(Area.Services)]
public class ServicesController(ServiceBookingService services) : ApiController
{
    /// <summary>All poojas and services</summary>
    [HttpGet("services")]
    public Task<List<TempleService>> List() => services.All();

    /// <summary>Change a service</summary>
    [HttpPut("services/{id}")]
    public Task<TempleService> Change(string id, ServiceInput input) => services.Change(id, input);

    /// <summary>Service booking list, newest first</summary>
    [HttpGet("service-bookings")]
    public Task<List<ServiceBooking>> Bookings() => services.Bookings();
}
