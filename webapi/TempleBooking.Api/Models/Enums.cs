using System.Text.Json.Serialization;

namespace TempleBooking.Api.Models;

public enum BookingStatus
{
    Pending,
    Confirmed,
    [JsonStringEnumMemberName("checkedin")]
    CheckedIn,
    Cancelled,
    Rejected,
}

public enum ServiceBookingStatus
{
    Confirmed,
    Cancelled,
}

public enum FestivalStatus
{
    Draft,
    Published,
}

/// <summary>The parts of the staff side that a role can open.</summary>
public enum Area
{
    Dashboard,
    Festivals,
    Pictures,
    Slots,
    Bookings,
    Reports,
    Services,
    Notices,
    Settings,
    Users,
    Roles,
    Gate,
}
