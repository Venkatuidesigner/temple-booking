using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using TempleBooking.Api.Data;
using TempleBooking.Api.Models;

namespace TempleBooking.Api.Services;

/// <summary>What the gate staff see. Checking in is in BookingService.</summary>
public partial class GateService(TempleDb db, IndiaClock clock)
{
    private const int ArrivalsShown = 8;

    public async Task<GateDay> Today()
    {
        var today = clock.Today;
        var slots = await db.Slots.AsNoTracking()
            .Include(x => x.Festival)
            .Where(x => x.VisitDate == today && x.IsActive && x.Festival!.Status == FestivalStatus.Published)
            .OrderBy(x => x.StartTime)
            .ToListAsync();
        var counts = await db.Bookings
            .TakingPlaces()
            .Where(x => x.VisitDate == today)
            .GroupBy(x => x.SlotId)
            .Select(x => new { SlotId = x.Key, Booked = x.Sum(b => b.People), Arrived = x.Sum(b => b.PeopleCame ?? 0) })
            .ToDictionaryAsync(x => x.SlotId);
        var arrivals = await WithSlot()
            .Where(x => x.VisitDate == today && x.Status == BookingStatus.CheckedIn)
            .OrderByDescending(x => x.CheckedInAt)
            .Take(ArrivalsShown)
            .ToListAsync();
        return new GateDay(
            Date: today,
            Slots: slots.Select(slot =>
            {
                var count = counts.GetValueOrDefault(slot.Id);
                return slot.ToGateModel(booked: count?.Booked ?? 0, arrived: count?.Arrived ?? 0);
            }).ToList(),
            Arrivals: arrivals.Select(x => x.ToGateModel()).ToList());
    }

    /// <summary>Bookings for today come first.</summary>
    public async Task<List<GateBooking>> Search(string typed)
    {
        var text = typed.Trim().ToUpperInvariant();
        // Staff may type only the last five letters of the booking number.
        var number = text.StartsWith("OAT-") ? text : "OAT-" + text;
        var found = TenDigits().IsMatch(text)
            ? await WithSlot().Where(x => x.Mobile == text).ToListAsync()
            : await WithSlot().Where(x => x.Ref == number).ToListAsync();
        return found.OrderByDescending(x => x.VisitDate == clock.Today).Select(x => x.ToGateModel()).ToList();
    }

    private IQueryable<BookingRow> WithSlot() => db.Bookings.AsNoTracking().Include(x => x.Slot!.Festival);

    [GeneratedRegex(@"\A[0-9]{10}\z")]
    private static partial Regex TenDigits();
}
