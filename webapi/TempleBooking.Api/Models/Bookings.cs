namespace TempleBooking.Api.Models;

/// <param name="Assist">Someone in the group needs help.</param>
/// <param name="Actual">People who really came.</param>
/// <param name="Reason">Why it was cancelled.</param>
public record Booking(
    string Ref,
    string Key,
    string FestivalId,
    DateOnly Date,
    string SlotId,
    string Name,
    string Mobile,
    int People,
    bool Assist,
    BookingStatus Status,
    DateTime CreatedAt,
    string? Email = null,
    string? Note = null,
    DateTime? CheckedInAt = null,
    int? Actual = null,
    string? Reason = null);

/// <param name="Key">One new key for each attempt. The same key returns the first booking, so a retry never books twice.</param>
/// <param name="Mobile">10 digits, starting with 6, 7, 8 or 9.</param>
/// <param name="Assist">Someone in the group needs help.</param>
public record BookingInput(
    string Key,
    string SlotId,
    string Name,
    string Mobile,
    int People,
    bool Assist,
    string? Email = null,
    string? Note = null);

public record BookingLookup(string Ref, string Mobile);

/// <param name="SlotId">The new time. It must belong to the same festival.</param>
public record ChangeTimeInput(string Ref, string Mobile, string SlotId);

public record SendCodeInput(string Mobile);

public record CodeLookup(string Mobile, string Code);

public record DecisionInput(bool Approve);

public record CancelInput(string Reason);

/// <param name="Actual">People who really came, from 1 to the number booked.</param>
public record CheckInInput(int Actual);
