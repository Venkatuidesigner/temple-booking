using TempleBooking.Api.Data;
using TempleBooking.Api.Models;

namespace TempleBooking.Api.Services;

public static class BookingQueries
{
    /// <summary>
    /// Bookings that take a place: waiting for approval, confirmed or checked in.
    /// Cancelled and rejected bookings give their places back.
    /// </summary>
    public static IQueryable<BookingRow> TakingPlaces(this IQueryable<BookingRow> bookings) =>
        bookings.Where(x => x.Status != BookingStatus.Cancelled && x.Status != BookingStatus.Rejected);
}
