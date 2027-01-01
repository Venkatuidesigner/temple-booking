using Microsoft.EntityFrameworkCore;
using TempleBooking.Api.Data;
using TempleBooking.Api.Models;

namespace TempleBooking.Api.Services;

/// <summary>The pictures a festival or the Photos page can use.</summary>
public class PictureService(TempleDb db, ChangeLog log)
{
    public async Task<List<Picture>> All()
    {
        var pictures = await db.Pictures.AsNoTracking().Where(x => x.IsActive).ToListAsync();
        return pictures.Select(x => x.ToModel()).ToList();
    }

    public Task<Picture> Add(PictureInput input) => db.InOneStep(() =>
    {
        var picture = new PictureRow { Id = NewId.For("p") };
        Fill(picture, input);
        db.Pictures.Add(picture);
        log.Write("Picture added", input.Name.En, "", input.Name.En);
        return Task.FromResult(picture.ToModel());
    });

    public Task<Picture> Change(string id, PictureInput input) => db.InOneStep(async () =>
    {
        var picture = await Find(id);
        var before = picture.Name.En;
        Fill(picture, input);
        log.Write("Picture changed", input.Name.En, before, input.Name.En);
        return picture.ToModel();
    });

    /// <summary>A picture that a festival still shows cannot be removed.</summary>
    public Task Remove(string id) => db.InOneStep(async () =>
    {
        var picture = await Find(id);
        if (await db.Festivals.AnyAsync(x => x.PictureId == id)) throw new RuleException("picture_used");
        picture.IsActive = false;
        log.Write("Picture removed", picture.Name.En, picture.Name.En, "");
        return true;
    });

    private async Task<PictureRow> Find(string id) =>
        await db.Pictures.FirstOrDefaultAsync(x => x.Id == id && x.IsActive)
            ?? throw new RuleException("not_found");

    private static void Fill(PictureRow picture, PictureInput input)
    {
        Check.Filled(input.Name);
        Check.Filled(input.Src);
        picture.Name = input.Name;
        picture.FileUrl = input.Src;
        picture.Credit = input.Credit;
        picture.InGallery = input.Gallery;
    }
}
