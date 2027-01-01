using System.Security.Cryptography;
using Microsoft.EntityFrameworkCore;
using TempleBooking.Api.Data;

namespace TempleBooking.Api.Services;

public static class NewId
{
    // No 0, O, 1, I or L, which are easy to mix up when read aloud.
    private const string Letters = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

    public static string For(string prefix) => prefix + Guid.NewGuid().ToString("N")[..8];

    /// <summary>A number such as OAT-AB2C3 that nobody else has.</summary>
    public static async Task<string> BookingNumber(TempleDb db, string prefix)
    {
        while (true)
        {
            var number = $"{prefix}-{RandomNumberGenerator.GetString(Letters, 5)}";
            var used = await db.Bookings.AnyAsync(x => x.Ref == number)
                || await db.ServiceBookings.AnyAsync(x => x.Ref == number);
            if (!used) return number;
        }
    }
}
