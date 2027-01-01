using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;
using TempleBooking.Api.Models;
using TempleBooking.Api.Services;

namespace TempleBooking.Api.Controllers;

[Route("api/public")]
[Tags(Groups.Public)]
public class PublicController(SiteService site, FestivalService festivals) : ApiController
{
    /// <summary>Everything the public pages show</summary>
    /// <remarks>On the real server the answer is kept for a few seconds, for the rush when booking opens.</remarks>
    [HttpGet("site")]
    [OutputCache(PolicyName = SiteCache.Policy)]
    public Task<PublicSite> Site() => site.Public();

    /// <summary>Fresh places left of one festival</summary>
    [HttpGet("festivals/{id}/slots")]
    public Task<List<SlotWithCount>> Slots(string id) => festivals.Slots(publishedOnly: true, id);
}
