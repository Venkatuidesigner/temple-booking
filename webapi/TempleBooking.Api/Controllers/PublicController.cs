using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;
using TempleBooking.Api.Models;
using TempleBooking.Api.Services;

namespace TempleBooking.Api.Controllers;

[Route("api/public")]
[Tags(Groups.Public)]
public class PublicController(SiteService site, FestivalService festivals) : ApiController
{
    /// <summary>Everything the public pages show, for the first page a visitor opens</summary>
    /// <remarks>On the real server this answer and the lists below are kept for a few seconds, for the rush when booking opens.</remarks>
    [HttpGet("site")]
    [OutputCache(PolicyName = SiteCache.Policy)]
    public Task<PublicSite> Site() => site.Public();

    /// <summary>Festivals on the website</summary>
    [HttpGet("festivals")]
    [OutputCache(PolicyName = SiteCache.Policy)]
    public Task<List<Festival>> Festivals() => site.Festivals();

    /// <summary>Time slots of these festivals, with the places taken</summary>
    [HttpGet("slots")]
    [OutputCache(PolicyName = SiteCache.Policy)]
    public Task<List<SlotWithCount>> AllSlots() => festivals.Slots(publishedOnly: true);

    /// <summary>Pictures of the gallery and the festivals</summary>
    [HttpGet("pictures")]
    [OutputCache(PolicyName = SiteCache.Policy)]
    public Task<List<Picture>> Pictures() => site.Pictures();

    /// <summary>Poojas and services on offer</summary>
    [HttpGet("services")]
    [OutputCache(PolicyName = SiteCache.Policy)]
    public Task<List<ServiceWithPlaces>> Services() => site.Services();

    /// <summary>Announcements shown now</summary>
    [HttpGet("announcements")]
    [OutputCache(PolicyName = SiteCache.Policy)]
    public Task<List<Announcement>> Announcements() => site.Announcements();

    /// <summary>Name, address, hours and history of the temple</summary>
    [HttpGet("temple")]
    [OutputCache(PolicyName = SiteCache.Policy)]
    public Task<Temple> Temple() => site.TempleDetails();

    /// <summary>Booking rules a visitor should know</summary>
    [HttpGet("settings")]
    [OutputCache(PolicyName = SiteCache.Policy)]
    public Task<SiteSettings> Settings() => site.Settings();

    /// <summary>Fresh places left of one festival</summary>
    [HttpGet("festivals/{id}/slots")]
    public Task<List<SlotWithCount>> Slots(string id) => festivals.Slots(publishedOnly: true, id);
}
