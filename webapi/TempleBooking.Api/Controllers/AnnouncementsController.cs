using Microsoft.AspNetCore.Mvc;
using TempleBooking.Api.Models;
using TempleBooking.Api.Security;
using TempleBooking.Api.Services;

namespace TempleBooking.Api.Controllers;

[Route("api/admin/announcements")]
[Tags(Groups.Content)]
[StaffOnly(Area.Notices)]
public class AnnouncementsController(AnnouncementService announcements) : ApiController
{
    /// <summary>All announcements, hidden ones too</summary>
    [HttpGet]
    public Task<List<Announcement>> List() => announcements.All();

    /// <summary>Add an announcement</summary>
    [HttpPost]
    [ProducesResponseType<Announcement>(StatusCodes.Status201Created)]
    public async Task<IActionResult> Add(AnnouncementInput input) => New(await announcements.Add(input));

    /// <summary>Show, hide or change an announcement</summary>
    [HttpPut("{id}")]
    public Task<Announcement> Change(string id, AnnouncementInput input) => announcements.Change(id, input);
}
