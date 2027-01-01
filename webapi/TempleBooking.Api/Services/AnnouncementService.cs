using Microsoft.EntityFrameworkCore;
using TempleBooking.Api.Data;
using TempleBooking.Api.Models;

namespace TempleBooking.Api.Services;

/// <summary>Notices on the website.</summary>
public class AnnouncementService(TempleDb db, ChangeLog log)
{
    public async Task<List<Announcement>> All()
    {
        var notices = await db.Announcements.AsNoTracking().OrderByDescending(x => x.NoticeDate).ToListAsync();
        return notices.Select(x => x.ToModel()).ToList();
    }

    public Task<Announcement> Add(AnnouncementInput input) => db.InOneStep(() =>
    {
        var notice = new AnnouncementRow { Id = NewId.For("n") };
        db.Announcements.Add(notice);
        return Task.FromResult(Fill(notice, input, before: ""));
    });

    public Task<Announcement> Change(string id, AnnouncementInput input) => db.InOneStep(async () =>
    {
        var notice = await db.Announcements.FirstOrDefaultAsync(x => x.Id == id)
            ?? throw new RuleException("not_found");
        return Fill(notice, input, before: ShownWord(notice.IsActive));
    });

    private Announcement Fill(AnnouncementRow notice, AnnouncementInput input, string before)
    {
        Check.Filled(input.Text);
        notice.NoticeDate = input.Date;
        notice.IsActive = input.Active;
        notice.IsUrgent = input.Urgent;
        notice.Text = input.Text;
        // Only the id, because the text can be longer than the log allows.
        log.Write("Announcement", notice.Id, before, ShownWord(input.Active));
        return notice.ToModel();
    }

    private static string ShownWord(bool active) => active ? "shown" : "hidden";
}
