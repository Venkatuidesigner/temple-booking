using Microsoft.EntityFrameworkCore;
using TempleBooking.Api.Data;
using TempleBooking.Api.Models;

namespace TempleBooking.Api.Services;

/// <summary>What the public pages show, and the settings and temple details behind them.</summary>
public class SiteService(
    TempleDb db, IndiaClock clock, ChangeLog log, FestivalService festivals, ServiceBookingService services)
{
    public async Task<PublicSite> Public()
    {
        return new PublicSite(
            Now: clock.Now,
            Temple: await TempleDetails(),
            Settings: await Settings(),
            Festivals: await Festivals(),
            Slots: await festivals.Slots(publishedOnly: true),
            Pictures: await Pictures(),
            Services: await Services(),
            Announcements: await Announcements());
    }

    public async Task<Temple> TempleDetails() =>
        (await db.Temple.AsNoTracking().Include(x => x.Hours).SingleAsync()).ToModel();

    public async Task<SiteSettings> Settings() =>
        (await db.Settings.AsNoTracking().SingleAsync()).ToModel();

    public Task<List<Festival>> Festivals() => festivals.Festivals(publishedOnly: true);

    /// <summary>Pictures of the gallery and of the festivals on the website.</summary>
    public async Task<List<Picture>> Pictures()
    {
        var shown = (await Festivals()).Select(x => x.Art).ToList();
        var pictures = await db.Pictures.AsNoTracking()
            .Where(x => x.IsActive && (x.InGallery || shown.Contains(x.Id)))
            .ToListAsync();
        return pictures.Select(x => x.ToModel()).ToList();
    }

    /// <summary>Empty while the temple has service booking switched off.</summary>
    public async Task<List<ServiceWithPlaces>> Services() =>
        (await Settings()).ServicesEnabled ? await services.Offered() : [];

    public async Task<List<Announcement>> Announcements()
    {
        var notices = await db.Announcements.AsNoTracking()
            .Where(x => x.IsActive)
            .OrderByDescending(x => x.NoticeDate)
            .ToListAsync();
        return notices.Select(x => x.ToModel()).ToList();
    }

    public Task<SiteSettings> ChangeSettings(SiteSettings input) => db.InOneStep(async () =>
    {
        if (input.MaxPeople < 1 || input.RetentionDays < 1 || input.CancelHours < 0)
            throw new RuleException("required");
        var settings = await db.Settings.SingleAsync();
        var before = Describe(settings);
        settings.MaxPeople = input.MaxPeople;
        settings.CancelHours = input.CancelHours;
        settings.ServicesEnabled = input.ServicesEnabled;
        settings.RetentionDays = input.RetentionDays;
        log.Write("Settings changed", "Booking rules", before, Describe(settings));
        return settings.ToModel();
    });

    public Task<Temple> ChangeTemple(Temple input) => db.InOneStep(async () =>
    {
        Check.Temple(input);
        var temple = await db.Temple.Include(x => x.Hours.Where(hours => hours.IsActive)).SingleAsync();
        log.Write("Temple details changed", input.Name.En, temple.Phone, input.Phone.Trim());
        temple.Name = input.Name;
        temple.Place = input.Place;
        temple.Deity = input.Deity;
        temple.History = input.History;
        temple.Address = input.Address;
        temple.Phone = input.Phone.Trim();
        temple.MapUrl = input.MapUrl.Trim();
        FillHours(temple, input.Hours);
        return temple.ToModel();
    });

    /// <summary>Uses the present rows again, so saving the form does not add new rows each time.</summary>
    private static void FillHours(TempleRow temple, List<OpeningHours> hours)
    {
        var rows = temple.Hours.ToList();
        for (var position = 0; position < hours.Count; position++)
        {
            var row = rows.ElementAtOrDefault(position);
            if (row is null)
            {
                row = new TempleHoursRow();
                temple.Hours.Add(row);
            }
            row.Label = hours[position].Label;
            row.FromTime = hours[position].From;
            row.ToTime = hours[position].To;
        }
        foreach (var extra in rows.Skip(hours.Count)) extra.IsActive = false;
    }

    private static string Describe(SettingsRow row) =>
        $"max {row.MaxPeople}, cancel {row.CancelHours} h, keep {row.RetentionDays} d, "
        + $"services {(row.ServicesEnabled ? "on" : "off")}";
}
