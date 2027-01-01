using Microsoft.EntityFrameworkCore;
using TempleBooking.Api.Data;
using TempleBooking.Api.Models;

namespace TempleBooking.Api.Services;

/// <summary>Every rule about festivals, their days and their time slots.</summary>
public class FestivalService(TempleDb db, IndiaClock clock, ChangeLog log, BookingService bookings)
{
    public async Task<List<Festival>> Festivals(bool publishedOnly)
    {
        var found = await db.Festivals
            .AsNoTracking()
            .Include(x => x.Activities)
            .Include(x => x.Dates)
            .AsSplitQuery()
            .Where(x => !publishedOnly || x.Status == FestivalStatus.Published)
            .ToListAsync();
        return found.Select(x => x.ToModel()).ToList();
    }

    public async Task<List<SlotWithCount>> Slots(bool publishedOnly, string? festivalId = null)
    {
        var slots = await db.Slots
            .AsNoTracking()
            .Where(x => x.IsActive)
            .Where(x => !publishedOnly || x.Festival!.Status == FestivalStatus.Published)
            .Where(x => festivalId == null || x.FestivalId == festivalId)
            .ToListAsync();
        var booked = await bookings.BookedCounts(festivalId);
        return slots
            .OrderBy(x => x.StartsAt)
            .Select(x => x.ToModel(booked.GetValueOrDefault(x.Id)))
            .ToList();
    }

    public Task<Festival> Add(FestivalInput input) => db.InOneStep(async () =>
    {
        var festival = new FestivalRow { Id = NewId.For("f") };
        db.Festivals.Add(festival);
        await Fill(festival, input);
        log.Write("Festival created", input.Name.En, "", Describe(festival));
        return festival.ToModel();
    });

    public Task<Festival> Change(string id, FestivalInput input) => db.InOneStep(async () =>
    {
        await db.LockSlotsOfFestival(id);
        var festival = await Find(id);
        var before = Describe(festival);
        await Fill(festival, input);
        log.Write("Festival changed", input.Name.En, before, Describe(festival));
        return festival.ToModel();
    });

    private async Task Fill(FestivalRow festival, FestivalInput input)
    {
        Check.Filled(input.Name);
        if (input.Dates.Count == 0) throw new RuleException("required");
        var differentDates = input.Dates.Select(x => x.Date).Distinct().Count();
        if (differentDates != input.Dates.Count) throw new RuleException("date_exists");
        var pictureId = string.IsNullOrWhiteSpace(input.Art) ? null : input.Art;
        if (pictureId is not null && !await db.Pictures.AnyAsync(x => x.Id == pictureId && x.IsActive))
            throw new RuleException("not_found");

        festival.PictureId = pictureId;
        festival.Status = input.Status;
        festival.NeedsApproval = input.NeedsApproval;
        festival.Name = input.Name;
        festival.Description = input.Desc;
        festival.Instructions = input.Instructions;
        FillActivities(festival, input.Activities);
        await FillDates(festival, input.Dates);
    }

    private static void FillActivities(FestivalRow festival, List<Bi> texts)
    {
        foreach (var old in festival.Activities.Where(x => x.Position >= texts.Count)) old.IsActive = false;
        for (var position = 0; position < texts.Count; position++)
        {
            var activity = festival.Activities.FirstOrDefault(x => x.Position == position);
            if (activity is null)
            {
                activity = new FestivalActivityRow { FestivalId = festival.Id, Position = position };
                festival.Activities.Add(activity);
            }
            activity.IsActive = true;
            activity.Text = texts[position];
        }
    }

    private async Task FillDates(FestivalRow festival, List<FestivalDate> dates)
    {
        await RemoveMissingDates(festival, dates);
        foreach (var date in dates)
        {
            var row = festival.Dates.FirstOrDefault(x => x.VisitDate == date.Date);
            if (row is null)
            {
                row = new FestivalDateRow { FestivalId = festival.Id, VisitDate = date.Date };
                festival.Dates.Add(row);
            }
            row.IsActive = true;
            row.IsOpen = date.Open;
            row.ClosesAt = date.ClosesAt;
        }
    }

    /// <summary>Takes out the days that are no longer listed, with their slots.</summary>
    private async Task RemoveMissingDates(FestivalRow festival, List<FestivalDate> dates)
    {
        var missing = festival.Dates.Where(x => x.IsActive && dates.All(date => date.Date != x.VisitDate));
        foreach (var old in missing)
        {
            var hasBookings = await db.Bookings
                .TakingPlaces()
                .AnyAsync(x => x.FestivalId == festival.Id && x.VisitDate == old.VisitDate);
            if (hasBookings) throw new RuleException("below_booked", old.VisitDate);
            old.IsActive = false;
            old.IsOpen = false;
            var slots = await db.Slots
                .Where(x => x.FestivalId == festival.Id && x.VisitDate == old.VisitDate)
                .ToListAsync();
            foreach (var slot in slots) slot.IsActive = false;
        }
    }

    public Task<Festival> SetDayOpen(string id, DateOnly date, bool open) => db.InOneStep(async () =>
    {
        // Waits for bookings being saved now, and makes the next ones see that the day has changed.
        await db.LockSlotsOfFestival(id);
        var festival = await Find(id);
        var day = FindDay(festival, date);
        log.Write(
            open ? "Day opened" : "Day closed",
            $"{festival.Name.En} {date:yyyy-MM-dd}",
            OpenWord(day.IsOpen),
            OpenWord(open));
        day.IsOpen = open;
        return festival.ToModel();
    });

    /// <summary>Stops all booking for one day and tells the public. Existing bookings are kept.</summary>
    public Task<StopResult> EmergencyStop(string id, DateOnly date, Bi text) => db.InOneStep(async () =>
    {
        // Waits for bookings being saved now, and makes the next ones see that the day has changed.
        await db.LockSlotsOfFestival(id);
        var festival = await Find(id);
        var day = FindDay(festival, date);
        Check.Filled(text);
        log.Write("Emergency stop", $"{festival.Name.En} {date:yyyy-MM-dd}", OpenWord(day.IsOpen), OpenWord(false));
        day.IsOpen = false;
        var notice = new AnnouncementRow
        {
            Id = NewId.For("n"),
            NoticeDate = clock.Today,
            IsActive = true,
            IsUrgent = true,
            Text = text,
        };
        db.Announcements.Add(notice);
        return new StopResult(festival.ToModel(), notice.ToModel());
    });

    public Task<SlotWithCount> AddSlot(NewSlotInput input) => db.InOneStep(async () =>
    {
        // Two slots for one festival are added one after the other, so the overlap check holds.
        await db.LockSlotsOfFestival(input.FestivalId);
        FindDay(await Find(input.FestivalId), input.Date);
        var slot = new SlotRow { Id = NewId.For("s"), FestivalId = input.FestivalId, VisitDate = input.Date };
        await FillSlot(slot, new SlotInput(input.Start, input.End, input.Capacity, input.WalkInQuota), 0);
        db.Slots.Add(slot);
        log.Write("Slot created", Label(slot), "", Describe(slot));
        return slot.ToModel(0);
    });

    public Task<SlotWithCount> ChangeSlot(string id, SlotInput input) => db.InOneStep(async () =>
    {
        await db.LockSlot(id);
        var slot = await FindSlot(id);
        var before = Describe(slot);
        var booked = await bookings.BookedCount(id);
        await FillSlot(slot, input, booked);
        log.Write("Slot changed", Label(slot), before, Describe(slot));
        return slot.ToModel(booked);
    });

    private async Task FillSlot(SlotRow slot, SlotInput input, int booked)
    {
        if (input.End <= input.Start) throw new RuleException("bad_time");
        if (input.Capacity < 1 || input.WalkInQuota < slot.WalkIns) throw new RuleException("bad_capacity");
        if (input.Capacity < booked) throw new RuleException("below_booked", booked);
        var others = await db.Slots
            .AsNoTracking()
            .Where(x => x.Id != slot.Id && x.IsActive)
            .Where(x => x.FestivalId == slot.FestivalId && x.VisitDate == slot.VisitDate)
            .ToListAsync();
        if (others.Any(x => x.StartTime < input.End && input.Start < x.EndTime))
            throw new RuleException("slot_overlap");
        slot.StartTime = input.Start;
        slot.EndTime = input.End;
        slot.Capacity = input.Capacity;
        slot.WalkInQuota = input.WalkInQuota;
    }

    public Task<SlotWithCount> SetSlotOpen(string id, bool open) => db.InOneStep(async () =>
    {
        await db.LockSlot(id);
        var slot = await FindSlot(id);
        log.Write(open ? "Slot reopened" : "Slot closed", Label(slot), OpenWord(slot.IsOpen), OpenWord(open));
        slot.IsOpen = open;
        return slot.ToModel(await bookings.BookedCount(id));
    });

    /// <summary>Adds to the number in the database, because two gates may count together.</summary>
    public Task<SlotWithCount> AddWalkIns(string id, int count) => db.InOneStep(async () =>
    {
        await db.LockSlot(id);
        var slot = await FindSlot(id);
        // As long, so a very large count cannot wrap round to a small number.
        var next = (long)slot.WalkIns + count;
        if (next > slot.WalkInQuota) throw new RuleException("walkin_full", slot.WalkInQuota - slot.WalkIns);
        if (next < 0 || count == 0) throw new RuleException("bad_people");
        log.Write("Walk-ins recorded", Label(slot), slot.WalkIns, next);
        slot.WalkIns = (int)next;
        return slot.ToModel(await bookings.BookedCount(id));
    });

    private async Task<FestivalRow> Find(string id) =>
        await db.Festivals
            .Include(x => x.Activities)
            .Include(x => x.Dates)
            .AsSplitQuery()
            .FirstOrDefaultAsync(x => x.Id == id)
            ?? throw new RuleException("not_found");

    private async Task<SlotRow> FindSlot(string id) =>
        await db.Slots.FirstOrDefaultAsync(x => x.Id == id && x.IsActive)
            ?? throw new RuleException("not_found");

    private static FestivalDateRow FindDay(FestivalRow festival, DateOnly date) =>
        festival.Dates.FirstOrDefault(x => x.VisitDate == date && x.IsActive)
            ?? throw new RuleException("not_found");

    private static string OpenWord(bool open) => open ? "open" : "closed";

    private static string Label(SlotRow slot) => $"{slot.StartsAt:yyyy-MM-dd HH:mm}";

    private static string Describe(SlotRow slot) =>
        $"{slot.StartTime:HH:mm}-{slot.EndTime:HH:mm}, capacity {slot.Capacity}, walk-in {slot.WalkInQuota}";

    private static string Describe(FestivalRow festival)
    {
        var days = festival.Dates
            .Where(x => x.IsActive)
            .OrderBy(x => x.VisitDate)
            .Select(x => $"{x.VisitDate:yyyy-MM-dd} {OpenWord(x.IsOpen)}");
        return $"{festival.Status}, {string.Join("; ", days)}";
    }
}
