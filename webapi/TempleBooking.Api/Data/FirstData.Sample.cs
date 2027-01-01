using System.Text.Json;
using TempleBooking.Api.Models;

namespace TempleBooking.Api.Data;

/// <summary>The invented data for development, read from the same files as the demo website.</summary>
public partial class FirstData
{
    private void AddSampleData(string folder)
    {
        AddSampleTemple(folder);
        AddSampleUsers(folder);
        AddSampleFestivals(folder);
        AddSampleBookings(folder);
        AddSampleServices(folder);
        AddSampleAnnouncements(folder);
    }

    private void AddSampleTemple(string folder)
    {
        var temple = Read<Temple>(folder, "temple");
        db.Temple.Add(new TempleRow
        {
            Name = temple.Name,
            Place = temple.Place,
            Deity = temple.Deity,
            History = temple.History,
            Address = temple.Address,
            Phone = temple.Phone,
            MapUrl = temple.MapUrl,
            Hours = temple.Hours
                .Select(x => new TempleHoursRow { Label = x.Label, FromTime = x.From, ToTime = x.To })
                .ToList(),
        });
        var settings = Read<SiteSettings>(folder, "settings");
        db.Settings.Add(new SettingsRow
        {
            MaxPeople = settings.MaxPeople,
            CancelHours = settings.CancelHours,
            ServicesEnabled = settings.ServicesEnabled,
            RetentionDays = settings.RetentionDays,
        });
    }

    private void AddSampleUsers(string folder)
    {
        foreach (var user in Read<List<User>>(folder, "users"))
            AddUser(
                id: user.Id,
                name: user.Name,
                username: user.Username,
                role: user.Role,
                active: user.Active,
                // A user without a password in the settings gets one that nobody knows.
                password: configuration[$"SampleData:Passwords:{user.Username}"] ?? Guid.NewGuid().ToString());
    }

    private void AddSampleFestivals(string folder)
    {
        db.Pictures.AddRange(Read<List<Picture>>(folder, "pictures").Select(x => new PictureRow
        {
            Id = x.Id,
            Name = x.Name,
            FileUrl = x.Src,
            Credit = x.Credit,
            InGallery = x.Gallery,
        }));
        db.Festivals.AddRange(Read<List<Festival>>(folder, "festivals").Select(x => new FestivalRow
        {
            Id = x.Id,
            PictureId = x.Art,
            Status = x.Status,
            NeedsApproval = x.NeedsApproval,
            Name = x.Name,
            Description = x.Desc,
            Instructions = x.Instructions,
            Activities = x.Activities
                .Select((text, position) => new FestivalActivityRow { Position = position, Text = text })
                .ToList(),
            Dates = x.Dates
                .Select(d => new FestivalDateRow { VisitDate = d.Date, IsOpen = d.Open, ClosesAt = d.ClosesAt })
                .ToList(),
        }));
        db.Slots.AddRange(Read<List<SlotWithCount>>(folder, "slots").Select(x => new SlotRow
        {
            Id = x.Id,
            FestivalId = x.FestivalId,
            VisitDate = x.Date,
            StartTime = x.Start,
            EndTime = x.End,
            Capacity = x.Capacity,
            WalkInQuota = x.WalkInQuota,
            WalkIns = x.WalkIns,
            IsOpen = x.Open,
        }));
    }

    private void AddSampleBookings(string folder)
    {
        db.Bookings.AddRange(Read<List<Booking>>(folder, "bookings").Select(x => new BookingRow
        {
            Ref = x.Ref,
            RequestKey = x.Key,
            SlotId = x.SlotId,
            FestivalId = x.FestivalId,
            VisitDate = x.Date,
            Name = x.Name,
            Mobile = x.Mobile,
            Email = x.Email,
            Note = x.Note,
            People = x.People,
            NeedsHelp = x.Assist,
            Status = x.Status,
            CreatedDate = x.CreatedAt,
            CheckedInAt = x.CheckedInAt,
            PeopleCame = x.Actual,
            CancelReason = x.Reason,
        }));
    }

    private void AddSampleServices(string folder)
    {
        db.Services.AddRange(Read<List<TempleService>>(folder, "services").Select(x => new ServiceRow
        {
            Id = x.Id,
            IsActive = x.Enabled,
            Name = x.Name,
            Description = x.Desc,
            Contribution = x.Contribution,
            Capacity = x.Capacity,
            Dates = x.Dates.Select(date => new ServiceDateRow { ServiceDate = date }).ToList(),
        }));
    }

    private void AddSampleAnnouncements(string folder)
    {
        db.Announcements.AddRange(Read<List<Announcement>>(folder, "announcements").Select(x => new AnnouncementRow
        {
            Id = x.Id,
            NoticeDate = x.Date,
            IsActive = x.Active,
            IsUrgent = x.Urgent,
            Text = x.Text,
        }));
    }

    private static T Read<T>(string folder, string name)
    {
        var options = new JsonSerializerOptions();
        JsonFormats.Apply(options);
        var text = File.ReadAllText(Path.Combine(folder, name + ".json"));
        return JsonSerializer.Deserialize<T>(text, options)!;
    }
}
