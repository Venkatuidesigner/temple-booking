namespace TempleBooking.Api.Models;

/// <param name="Open">Booking switch of the day.</param>
/// <param name="ClosesAt">Online booking stops at this time.</param>
public record FestivalDate(DateOnly Date, bool Open, DateTime ClosesAt);

/// <param name="Art">The id of a picture, or empty.</param>
public record Festival(
    string Id,
    string Art,
    FestivalStatus Status,
    bool NeedsApproval,
    Bi Name,
    Bi Desc,
    List<Bi> Activities,
    Bi Instructions,
    List<FestivalDate> Dates);

/// <param name="Art">The id of a picture, or empty.</param>
public record FestivalInput(
    string Art,
    FestivalStatus Status,
    bool NeedsApproval,
    Bi Name,
    Bi Desc,
    List<Bi> Activities,
    Bi Instructions,
    List<FestivalDate> Dates);

/// <param name="WalkInQuota">Places kept for people without a booking.</param>
/// <param name="Booked">People in pending, confirmed and checked-in bookings.</param>
public record SlotWithCount(
    string Id,
    string FestivalId,
    DateOnly Date,
    TimeOnly Start,
    TimeOnly End,
    int Capacity,
    int WalkInQuota,
    int WalkIns,
    bool Open,
    int Booked = 0);

public record NewSlotInput(
    string FestivalId,
    DateOnly Date,
    TimeOnly Start,
    TimeOnly End,
    int Capacity,
    int WalkInQuota);

/// <summary>Walk-ins and open are left out, so saving the form cannot undo a change made at the gate.</summary>
public record SlotInput(TimeOnly Start, TimeOnly End, int Capacity, int WalkInQuota);

public record OpenInput(bool Open);

public record StopInput(Bi Text);

public record StopResult(Festival Festival, Announcement Announcement);
