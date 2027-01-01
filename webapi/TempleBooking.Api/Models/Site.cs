namespace TempleBooking.Api.Models;

public record OpeningHours(Bi Label, TimeOnly From, TimeOnly To);

public record Temple(
    Bi Name,
    Bi Place,
    Bi Deity,
    Bi History,
    Bi Address,
    string Phone,
    string MapUrl,
    List<OpeningHours> Hours);

/// <summary>The booking rules.</summary>
/// <param name="MaxPeople">Most people in one booking.</param>
/// <param name="CancelHours">Hours before the visit when changing and cancelling stop.</param>
/// <param name="ServicesEnabled">Shows poojas and services on the website.</param>
/// <param name="RetentionDays">Days to keep names and mobile numbers after the visit.</param>
public record SiteSettings(int MaxPeople, int CancelHours, bool ServicesEnabled, int RetentionDays);

/// <summary>Everything the public pages show.</summary>
/// <param name="Now">India time on the server.</param>
/// <param name="Festivals">Published festivals only.</param>
/// <param name="Services">Empty when services are switched off.</param>
/// <param name="Announcements">Active announcements only.</param>
public record PublicSite(
    DateTime Now,
    Temple Temple,
    SiteSettings Settings,
    List<Festival> Festivals,
    List<SlotWithCount> Slots,
    List<Picture> Pictures,
    List<ServiceWithPlaces> Services,
    List<Announcement> Announcements);

public record Picture(string Id, Bi Name, string Src, string Credit, bool Gallery = false);

/// <param name="Src">The address given by the upload API.</param>
/// <param name="Gallery">Shown on the public Photos page.</param>
public record PictureInput(Bi Name, string Src, string Credit, bool Gallery = false);

/// <param name="Url">Use this as the src of a picture or the photo of a user.</param>
public record UploadResult(string Url);

public record Announcement(string Id, DateOnly Date, bool Active, bool Urgent, Bi Text);

public record AnnouncementInput(DateOnly Date, bool Active, bool Urgent, Bi Text);
