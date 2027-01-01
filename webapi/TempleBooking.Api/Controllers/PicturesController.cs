using Microsoft.AspNetCore.Mvc;
using TempleBooking.Api.Models;
using TempleBooking.Api.Security;
using TempleBooking.Api.Services;

namespace TempleBooking.Api.Controllers;

[Route("api/admin")]
[Tags(Groups.Content)]
public class PicturesController(PictureService pictures, ImageStore images) : ApiController
{
    /// <summary>Store one image and get its address</summary>
    /// <remarks>JPEG, PNG or WebP, up to 3 MB.</remarks>
    [HttpPost("uploads")]
    [StaffOnly(Area.Pictures, Area.Users)]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(ImageStore.MostBytes + 100_000)]
    [ProducesResponseType<UploadResult>(StatusCodes.Status201Created)]
    public async Task<IActionResult> Upload(IFormFile file) => New(new UploadResult(await images.Save(file)));

    /// <summary>All pictures</summary>
    [HttpGet("pictures")]
    [StaffOnly(Area.Pictures, Area.Festivals)]
    public Task<List<Picture>> List() => pictures.All();

    /// <summary>Add a picture</summary>
    [HttpPost("pictures")]
    [StaffOnly(Area.Pictures)]
    [ProducesResponseType<Picture>(StatusCodes.Status201Created)]
    public async Task<IActionResult> Add(PictureInput input) => New(await pictures.Add(input));

    /// <summary>Change a picture</summary>
    [HttpPut("pictures/{id}")]
    [StaffOnly(Area.Pictures)]
    public Task<Picture> Change(string id, PictureInput input) => pictures.Change(id, input);

    /// <summary>Remove a picture that no festival uses</summary>
    [HttpDelete("pictures/{id}")]
    [StaffOnly(Area.Pictures)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Remove(string id)
    {
        await pictures.Remove(id);
        return NoContent();
    }
}
