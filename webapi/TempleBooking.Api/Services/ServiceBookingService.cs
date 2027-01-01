using Microsoft.EntityFrameworkCore;
using TempleBooking.Api.Data;
using TempleBooking.Api.Models;

namespace TempleBooking.Api.Services;

/// <summary>Poojas and other services: what is offered, and who booked.</summary>
public class ServiceBookingService(TempleDb db, IndiaClock clock, ChangeLog log)
{
    public async Task<ServiceBooking> Book(ServiceBookingInput input)
    {
        Check.Filled(input.Key);
        try
        {
            return await db.InOneStep(() => AddBooking(input));
        }
        catch (DbUpdateException problem) when (TempleDb.IsDuplicate(problem))
        {
            // Two requests came together and the database refused the second one.
            db.ChangeTracker.Clear();
            var first = await db.ServiceBookings.FirstOrDefaultAsync(x => x.RequestKey == input.Key);
            if (first is not null) return first.ToModel();
            if (await HasBooking(input)) throw new RuleException("duplicate_mobile");
            throw;
        }
    }

    private async Task<ServiceBooking> AddBooking(ServiceBookingInput input)
    {
        await db.LockService(input.ServiceId);
        var same = await db.ServiceBookings.FirstOrDefaultAsync(x => x.RequestKey == input.Key);
        if (same is not null) return same.ToModel();

        var settings = await db.Settings.SingleAsync();
        var service = await db.Services.Include(x => x.Dates).FirstOrDefaultAsync(x => x.Id == input.ServiceId);
        var offered = settings.ServicesEnabled
            && service is { IsActive: true }
            && service.Dates.Any(x => x.ServiceDate == input.Date && x.IsActive)
            && input.Date >= clock.Today;
        if (!offered) throw new RuleException("slot_closed");
        Check.Person(input.Name, input.Mobile);
        if (await HasBooking(input)) throw new RuleException("duplicate_mobile");
        var booked = await db.ServiceBookings.CountAsync(x =>
            x.ServiceId == input.ServiceId
            && x.ServiceDate == input.Date
            && x.Status == ServiceBookingStatus.Confirmed);
        if (booked >= service!.Capacity) throw new RuleException("slot_full", 0);

        var booking = new ServiceBookingRow
        {
            Ref = await NewId.BookingNumber(db, "SVC"),
            RequestKey = input.Key,
            ServiceId = input.ServiceId,
            ServiceDate = input.Date,
            Name = input.Name.Trim(),
            Mobile = input.Mobile,
            Status = ServiceBookingStatus.Confirmed,
            CreatedDate = clock.Now,
        };
        db.ServiceBookings.Add(booking);
        log.Write("Service booked", booking.Ref, "", service.Name.En);
        return booking.ToModel();
    }

    private Task<bool> HasBooking(ServiceBookingInput input) =>
        db.ServiceBookings.AnyAsync(x =>
            x.ServiceId == input.ServiceId
            && x.ServiceDate == input.Date
            && x.Mobile == input.Mobile
            && x.Status == ServiceBookingStatus.Confirmed);

    public async Task<List<TempleService>> All()
    {
        var services = await db.Services.AsNoTracking().Include(x => x.Dates).ToListAsync();
        return services.Select(x => x.ToModel()).ToList();
    }

    public async Task<List<ServiceBooking>> Bookings()
    {
        var found = await db.ServiceBookings.AsNoTracking().OrderByDescending(x => x.CreatedDate).ToListAsync();
        return found.Select(x => x.ToModel()).ToList();
    }

    /// <summary>What the website offers, with the places left on each date.</summary>
    public async Task<List<ServiceWithPlaces>> Offered()
    {
        var services = await db.Services.AsNoTracking().Include(x => x.Dates).Where(x => x.IsActive).ToListAsync();
        var booked = await db.ServiceBookings
            .Where(x => x.Status == ServiceBookingStatus.Confirmed)
            .GroupBy(x => new { x.ServiceId, x.ServiceDate })
            .Select(x => new { x.Key.ServiceId, x.Key.ServiceDate, Count = x.Count() })
            .ToListAsync();
        return services.Select(service =>
        {
            return service.ToModel(placesLeft: date =>
            {
                var onThisDate = booked.FirstOrDefault(x => x.ServiceId == service.Id && x.ServiceDate == date);
                return service.Capacity - (onThisDate?.Count ?? 0);
            });
        }).ToList();
    }

    public Task<TempleService> Change(string id, ServiceInput input) => db.InOneStep(async () =>
    {
        await db.LockService(id);
        var service = await db.Services.Include(x => x.Dates).FirstOrDefaultAsync(x => x.Id == id)
            ?? throw new RuleException("not_found");
        Check.Filled(input.Name);
        if (input.Capacity < 1 || input.Contribution < 0) throw new RuleException("bad_capacity");

        var before = Describe(service);
        foreach (var old in service.Dates.Where(x => x.IsActive && !input.Dates.Contains(x.ServiceDate)))
        {
            var hasBookings = await db.ServiceBookings.AnyAsync(x =>
                x.ServiceId == id
                && x.ServiceDate == old.ServiceDate
                && x.Status == ServiceBookingStatus.Confirmed);
            if (hasBookings) throw new RuleException("below_booked", old.ServiceDate);
            old.IsActive = false;
        }
        foreach (var date in input.Dates.Distinct())
        {
            var row = service.Dates.FirstOrDefault(x => x.ServiceDate == date);
            if (row is null) service.Dates.Add(new ServiceDateRow { ServiceId = id, ServiceDate = date });
            else row.IsActive = true;
        }
        service.IsActive = input.Enabled;
        service.Name = input.Name;
        service.Description = input.Desc;
        service.Contribution = input.Contribution;
        service.Capacity = input.Capacity;
        log.Write("Service changed", input.Name.En, before, Describe(service));
        return service.ToModel();
    });

    private static string Describe(ServiceRow service) =>
        $"{(service.IsActive ? "offered" : "off")}, ₹{service.Contribution:0.##}, {service.Capacity} a day";
}
