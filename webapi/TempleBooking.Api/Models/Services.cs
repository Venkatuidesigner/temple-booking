namespace TempleBooking.Api.Models;

/// <param name="Contribution">Rupees, paid at the temple.</param>
/// <param name="Capacity">Bookings for each date.</param>
public record TempleService(
    string Id,
    bool Enabled,
    Bi Name,
    Bi Desc,
    decimal Contribution,
    int Capacity,
    List<DateOnly> Dates);

/// <param name="Contribution">Rupees, paid at the temple.</param>
/// <param name="Capacity">Bookings for each date.</param>
public record ServiceInput(
    bool Enabled,
    Bi Name,
    Bi Desc,
    decimal Contribution,
    int Capacity,
    List<DateOnly> Dates);

/// <param name="Left">Places left by date.</param>
public record ServiceWithPlaces(
    string Id,
    bool Enabled,
    Bi Name,
    Bi Desc,
    decimal Contribution,
    int Capacity,
    List<DateOnly> Dates,
    Dictionary<DateOnly, int> Left);

public record ServiceBooking(
    string Ref,
    string Key,
    string ServiceId,
    DateOnly Date,
    string Name,
    string Mobile,
    DateTime CreatedAt,
    ServiceBookingStatus Status);

/// <param name="Key">One new key for each attempt, as for a festival booking.</param>
public record ServiceBookingInput(string Key, string ServiceId, DateOnly Date, string Name, string Mobile);
