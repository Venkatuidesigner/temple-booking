using Microsoft.EntityFrameworkCore;
using TempleBooking.Api.Data;
using TempleBooking.Api.Models;

namespace TempleBooking.Api.Services;

/// <summary>Every rule about festival bookings: book, move, cancel, approve and check in.</summary>
public class BookingService(TempleDb db, IndiaClock clock, ChangeLog log)
{
    public async Task<Booking> Book(BookingInput input)
    {
        Check.Filled(input.Key);
        Check.Person(input.Name, input.Mobile, input.Email);
        try
        {
            return await db.InOneStep(() => AddBooking(input));
        }
        catch (DbUpdateException problem) when (TempleDb.IsDuplicate(problem))
        {
            // Two requests came together and the database refused the second one.
            db.ChangeTracker.Clear();
            var first = await db.Bookings.FirstOrDefaultAsync(x => x.RequestKey == input.Key);
            if (first is not null) return first.ToModel();
            var slot = await FindSlot(input.SlotId);
            if (await HasActiveBooking(slot, input.Mobile)) throw new RuleException("duplicate_mobile");
            throw;
        }
    }

    private async Task<Booking> AddBooking(BookingInput input)
    {
        // From here on, nobody else can book this slot until this booking is saved.
        await db.LockSlot(input.SlotId);
        var same = await db.Bookings.FirstOrDefaultAsync(x => x.RequestKey == input.Key);
        if (same is not null) return same.ToModel();

        var slot = await FindSlot(input.SlotId);
        var settings = await db.Settings.SingleAsync();
        if (input.People < 1 || input.People > settings.MaxPeople) throw new RuleException("bad_people");
        await CheckCanBook(slot, input.People);
        if (await HasActiveBooking(slot, input.Mobile)) throw new RuleException("duplicate_mobile");

        var booking = new BookingRow
        {
            Ref = await NewId.BookingNumber(db, "OAT"),
            RequestKey = input.Key,
            SlotId = slot.Id,
            FestivalId = slot.FestivalId,
            VisitDate = slot.VisitDate,
            Name = input.Name.Trim(),
            Mobile = input.Mobile,
            Email = input.Email,
            Note = input.Note,
            People = input.People,
            NeedsHelp = input.Assist,
            Status = FirstStatus(slot),
            CreatedDate = clock.Now,
        };
        db.Bookings.Add(booking);
        log.Write("Booking created", booking.Ref, "", $"{booking.Status}, {booking.People}");
        return booking.ToModel();
    }

    /// <summary>Gives one answer for a wrong number and a wrong mobile, so nobody learns which was right.</summary>
    public async Task<BookingRow> FindMine(string bookingRef, string mobile)
    {
        var number = bookingRef.Trim().ToUpperInvariant();
        var mobileNumber = mobile.Trim();
        return await db.Bookings.FirstOrDefaultAsync(x => x.Ref == number && x.Mobile == mobileNumber)
            ?? throw new RuleException("not_found");
    }

    /// <summary>Moves a booking to another time of the same festival. The booking number stays the same.</summary>
    public Task<Booking> ChangeTime(ChangeTimeInput input) => db.InOneStep(async () =>
    {
        await db.LockBooking(input.Ref.Trim().ToUpperInvariant());
        var booking = await FindMine(input.Ref, input.Mobile);
        // Always in the same order, so two people swapping times never wait for each other.
        foreach (var id in new[] { booking.SlotId, input.SlotId }.Distinct().Order(StringComparer.Ordinal))
            await db.LockSlot(id);
        var from = await FindSlot(booking.SlotId);
        var to = await FindSlot(input.SlotId);

        CheckNotUsed(booking);
        await CheckNotTooLate(from);
        if (to.Id == from.Id) throw new RuleException("same_slot");
        if (to.FestivalId != booking.FestivalId) throw new RuleException("not_found");
        await CheckCanBook(to, booking.People);
        if (await HasActiveBooking(to, booking.Mobile!, booking.Ref)) throw new RuleException("duplicate_mobile");

        booking.SlotId = to.Id;
        booking.VisitDate = to.VisitDate;
        booking.Status = FirstStatus(to);
        log.Write("Booking time changed", booking.Ref, Label(from), Label(to));
        return booking.ToModel();
    }, whenDuplicate: "duplicate_mobile");

    public Task<Booking> CancelMine(BookingLookup input) => db.InOneStep(async () =>
    {
        await db.LockBooking(input.Ref.Trim().ToUpperInvariant());
        var booking = await FindMine(input.Ref, input.Mobile);
        CheckNotUsed(booking);
        await CheckNotTooLate(await FindSlot(booking.SlotId));
        return Cancel(booking, "Devotee request");
    });

    public Task<Booking> CancelByStaff(string bookingRef, string reason) => db.InOneStep(async () =>
    {
        var booking = await FindForChange(bookingRef);
        CheckNotUsed(booking);
        Check.Filled(reason);
        return Cancel(booking, reason.Trim());
    });

    public Task<Booking> Decide(string bookingRef, bool approve) => db.InOneStep(async () =>
    {
        var booking = await FindForChange(bookingRef);
        if (booking.Status != BookingStatus.Pending) throw new RuleException("not_active");
        booking.Status = approve ? BookingStatus.Confirmed : BookingStatus.Rejected;
        log.Write(
            approve ? "Booking approved" : "Booking rejected",
            booking.Ref,
            BookingStatus.Pending,
            booking.Status);
        return booking.ToModel();
    });

    /// <summary>Records who came. At the gate this works once, and only on the day of the visit.</summary>
    /// <param name="again">True only when the office allows a second entry.</param>
    public Task<BookingRow> CheckIn(string bookingRef, int actual, bool again) => db.InOneStep(async () =>
    {
        var booking = await FindForChange(bookingRef);
        var before = booking.CheckedInAt;
        var wasIn = booking.Status == BookingStatus.CheckedIn;
        if (wasIn && !again) throw new RuleException("already_in", booking.CheckedInAt);
        if (booking.Status == BookingStatus.Pending) throw new RuleException("not_approved");
        if (!wasIn && booking.Status != BookingStatus.Confirmed) throw new RuleException("not_active");
        if (!again && booking.VisitDate != clock.Today) throw new RuleException("other_day", booking.VisitDate);
        if (actual < 1 || actual > booking.People) throw new RuleException("bad_people");

        booking.Status = BookingStatus.CheckedIn;
        booking.CheckedInAt = clock.Now;
        booking.PeopleCame = actual;
        log.Write(
            wasIn ? "Repeat check-in allowed" : "Checked in",
            booking.Ref,
            before?.ToString("yyyy-MM-dd HH:mm"),
            $"{clock.Now:yyyy-MM-dd HH:mm}, {actual} of {booking.People}");
        return booking;
    });

    public async Task<List<Booking>> List(string? festivalId, DateOnly? date, BookingStatus? status)
    {
        var found = await db.Bookings.AsNoTracking()
            .Where(x => festivalId == null || x.FestivalId == festivalId)
            .Where(x => date == null || x.VisitDate == date)
            .Where(x => status == null || x.Status == status)
            .OrderByDescending(x => x.CreatedDate)
            .ToListAsync();
        return found.Select(x => x.ToModel()).ToList();
    }

    public async Task<List<Booking>> ListForMobile(string mobile)
    {
        var found = await db.Bookings.AsNoTracking()
            .Where(x => x.Mobile == mobile)
            .OrderByDescending(x => x.VisitDate)
            .ToListAsync();
        return found.Select(x => x.ToModel()).ToList();
    }

    /// <summary>People in active bookings of each slot. Slots without bookings are not in the list.</summary>
    public Task<Dictionary<string, int>> BookedCounts(string? festivalId = null) =>
        db.Bookings
            .TakingPlaces()
            .Where(x => festivalId == null || x.FestivalId == festivalId)
            .GroupBy(x => x.SlotId)
            .Select(x => new { SlotId = x.Key, People = x.Sum(b => b.People) })
            .ToDictionaryAsync(x => x.SlotId, x => x.People);

    public Task<int> BookedCount(string slotId) =>
        db.Bookings.TakingPlaces().Where(x => x.SlotId == slotId).SumAsync(x => x.People);

    /// <summary>The festival, the day and the slot are open, and enough places are left.</summary>
    private async Task CheckCanBook(SlotRow slot, int people)
    {
        var day = slot.Festival!.Dates.FirstOrDefault(x => x.VisitDate == slot.VisitDate && x.IsActive);
        var canBook = slot.EndsAt > clock.Now
            && slot.Festival.Status == FestivalStatus.Published
            && day is { IsOpen: true }
            && day.ClosesAt > clock.Now
            && slot.IsOpen;
        if (!canBook) throw new RuleException("slot_closed");
        var left = slot.Capacity - await BookedCount(slot.Id);
        if (people > left) throw new RuleException("slot_full", Math.Max(left, 0));
    }

    /// <summary>One mobile number can have one booking for each festival and day.</summary>
    /// <param name="exceptRef">The booking being moved, which does not count against itself.</param>
    private Task<bool> HasActiveBooking(SlotRow slot, string mobile, string? exceptRef = null) =>
        db.Bookings
            .TakingPlaces()
            .Where(x => x.FestivalId == slot.FestivalId && x.VisitDate == slot.VisitDate)
            .AnyAsync(x => x.Mobile == mobile && x.Ref != exceptRef);

    /// <summary>Devotees can change or cancel only until some hours before the visit.</summary>
    private async Task CheckNotTooLate(SlotRow slot)
    {
        var settings = await db.Settings.SingleAsync();
        if (clock.Now > slot.StartsAt.AddHours(-settings.CancelHours)) throw new RuleException("cancel_late");
    }

    private static void CheckNotUsed(BookingRow booking)
    {
        if (booking.Status is not (BookingStatus.Pending or BookingStatus.Confirmed))
            throw new RuleException("not_active");
    }

    private Booking Cancel(BookingRow booking, string reason)
    {
        // The reason stays out of the log. It can hold a name, and the log is not emptied after the visit.
        log.Write("Booking cancelled", booking.Ref, booking.Status, BookingStatus.Cancelled);
        booking.Status = BookingStatus.Cancelled;
        booking.CancelReason = reason;
        return booking.ToModel();
    }

    private async Task<SlotRow> FindSlot(string id) =>
        await db.Slots.Include(x => x.Festival!.Dates).FirstOrDefaultAsync(x => x.Id == id && x.IsActive)
            ?? throw new RuleException("not_found");

    private async Task<BookingRow> FindForChange(string bookingRef)
    {
        await db.LockBooking(bookingRef);
        return await db.Bookings.Include(x => x.Slot!.Festival).FirstOrDefaultAsync(x => x.Ref == bookingRef)
            ?? throw new RuleException("not_found");
    }

    /// <summary>Some festivals need the temple to approve each booking.</summary>
    private static BookingStatus FirstStatus(SlotRow slot) =>
        slot.Festival!.NeedsApproval ? BookingStatus.Pending : BookingStatus.Confirmed;

    private static string Label(SlotRow slot) => $"{slot.StartsAt:yyyy-MM-dd HH:mm}";
}
