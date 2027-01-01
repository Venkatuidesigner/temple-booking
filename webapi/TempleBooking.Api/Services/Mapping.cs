using TempleBooking.Api.Data;
using TempleBooking.Api.Models;

namespace TempleBooking.Api.Services;

/// <summary>Turns table rows into the shapes the app reads. Names on the left are the names in the JSON.</summary>
public static class Mapping
{
    public static Temple ToModel(this TempleRow row) => new(
        Name: row.Name,
        Place: row.Place,
        Deity: row.Deity,
        History: row.History,
        Address: row.Address,
        Phone: row.Phone,
        MapUrl: row.MapUrl,
        Hours: row.Hours
            .Where(x => x.IsActive)
            .OrderBy(x => x.FromTime)
            .Select(x => new OpeningHours(x.Label, x.FromTime, x.ToTime))
            .ToList());

    public static SiteSettings ToModel(this SettingsRow row) => new(
        MaxPeople: row.MaxPeople,
        CancelHours: row.CancelHours,
        ServicesEnabled: row.ServicesEnabled,
        RetentionDays: row.RetentionDays);

    public static Festival ToModel(this FestivalRow row) => new(
        Id: row.Id,
        Art: row.PictureId ?? "",
        Status: row.Status,
        NeedsApproval: row.NeedsApproval,
        Name: row.Name,
        Desc: row.Description,
        Activities: row.Activities
            .Where(x => x.IsActive)
            .OrderBy(x => x.Position)
            .Select(x => x.Text)
            .ToList(),
        Instructions: row.Instructions,
        Dates: row.Dates
            .Where(x => x.IsActive)
            .OrderBy(x => x.VisitDate)
            .Select(x => new FestivalDate(x.VisitDate, x.IsOpen, x.ClosesAt))
            .ToList());

    public static SlotWithCount ToModel(this SlotRow row, int booked) => new(
        Id: row.Id,
        FestivalId: row.FestivalId,
        Date: row.VisitDate,
        Start: row.StartTime,
        End: row.EndTime,
        Capacity: row.Capacity,
        WalkInQuota: row.WalkInQuota,
        WalkIns: row.WalkIns,
        Open: row.IsOpen,
        Booked: booked);

    /// <summary>The festival must be loaded with the slot.</summary>
    public static GateSlot ToGateModel(this SlotRow row, int booked, int arrived) => new(
        Id: row.Id,
        FestivalId: row.FestivalId,
        FestivalName: row.Festival!.Name,
        Date: row.VisitDate,
        Start: row.StartTime,
        End: row.EndTime,
        Capacity: row.Capacity,
        WalkInQuota: row.WalkInQuota,
        WalkIns: row.WalkIns,
        Open: row.IsOpen,
        Booked: booked,
        Arrived: arrived);

    public static Booking ToModel(this BookingRow row) => new(
        Ref: row.Ref,
        Key: row.RequestKey,
        FestivalId: row.FestivalId,
        Date: row.VisitDate,
        SlotId: row.SlotId,
        Name: row.Name ?? "",
        Mobile: row.Mobile ?? "",
        People: row.People,
        Assist: row.NeedsHelp,
        Status: row.Status,
        CreatedAt: row.CreatedDate,
        Email: row.Email,
        Note: row.Note,
        CheckedInAt: row.CheckedInAt,
        Actual: row.PeopleCame,
        Reason: row.CancelReason);

    /// <summary>The slot and its festival must be loaded with the booking.</summary>
    public static GateBooking ToGateModel(this BookingRow row) => new(
        Ref: row.Ref,
        Name: row.Name ?? "",
        MobileEnd: LastFour(row.Mobile),
        FestivalId: row.FestivalId,
        FestivalName: row.Slot!.Festival!.Name,
        Date: row.VisitDate,
        SlotId: row.SlotId,
        Start: row.Slot.StartTime,
        End: row.Slot.EndTime,
        People: row.People,
        Assist: row.NeedsHelp,
        Status: row.Status,
        CheckedInAt: row.CheckedInAt,
        Actual: row.PeopleCame);

    private static string LastFour(string? mobile) => mobile is null ? "" : mobile[^4..];

    public static Picture ToModel(this PictureRow row) => new(
        Id: row.Id,
        Name: row.Name,
        Src: row.FileUrl,
        Credit: row.Credit,
        Gallery: row.InGallery);

    public static Announcement ToModel(this AnnouncementRow row) => new(
        Id: row.Id,
        Date: row.NoticeDate,
        Active: row.IsActive,
        Urgent: row.IsUrgent,
        Text: row.Text);

    public static TempleService ToModel(this ServiceRow row) => new(
        Id: row.Id,
        Enabled: row.IsActive,
        Name: row.Name,
        Desc: row.Description,
        Contribution: row.Contribution,
        Capacity: row.Capacity,
        Dates: row.ActiveDates());

    /// <param name="placesLeft">Gives the places left on a date.</param>
    public static ServiceWithPlaces ToModel(this ServiceRow row, Func<DateOnly, int> placesLeft) => new(
        Id: row.Id,
        Enabled: row.IsActive,
        Name: row.Name,
        Desc: row.Description,
        Contribution: row.Contribution,
        Capacity: row.Capacity,
        Dates: row.ActiveDates(),
        Left: row.ActiveDates().ToDictionary(date => date, placesLeft));

    private static List<DateOnly> ActiveDates(this ServiceRow row) =>
        row.Dates.Where(x => x.IsActive).Select(x => x.ServiceDate).Order().ToList();

    public static ServiceBooking ToModel(this ServiceBookingRow row) => new(
        Ref: row.Ref,
        Key: row.RequestKey,
        ServiceId: row.ServiceId,
        Date: row.ServiceDate,
        Name: row.Name ?? "",
        Mobile: row.Mobile ?? "",
        CreatedAt: row.CreatedDate,
        Status: row.Status);

    public static Role ToModel(this RoleRow row) => new(
        Id: row.Id,
        Name: new Bi(row.NameTa, row.NameEn),
        Areas: row.Areas.Where(x => x.IsActive).Select(x => x.Area).Order().ToList());

    public static User ToModel(this UserRow row) => new(
        Id: row.Id,
        Name: row.Name,
        Username: row.Username,
        Role: row.RoleId,
        Active: row.IsActive,
        Photo: row.PhotoUrl);
}
