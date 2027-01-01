namespace TempleBooking.Api.Models;

public record GateDay(DateOnly Date, List<GateSlot> Slots, List<GateBooking> Arrivals);

/// <param name="Booked">People expected.</param>
/// <param name="Arrived">People checked in so far.</param>
public record GateSlot(
    string Id,
    string FestivalId,
    Bi FestivalName,
    DateOnly Date,
    TimeOnly Start,
    TimeOnly End,
    int Capacity,
    int WalkInQuota,
    int WalkIns,
    bool Open,
    int Booked,
    int Arrived);

/// <summary>Only what the gate needs: no email, note or full mobile number.</summary>
/// <param name="MobileEnd">The last 4 digits.</param>
public record GateBooking(
    string Ref,
    string Name,
    string MobileEnd,
    string FestivalId,
    Bi FestivalName,
    DateOnly Date,
    string SlotId,
    TimeOnly Start,
    TimeOnly End,
    int People,
    bool Assist,
    BookingStatus Status,
    DateTime? CheckedInAt = null,
    int? Actual = null);

/// <param name="Text">OAT-AB2C3, AB2C3 or a 10-digit mobile number.</param>
public record GateSearchInput(string Text);

/// <param name="Count">Below zero takes walk-ins away.</param>
public record WalkInInput(int Count);
