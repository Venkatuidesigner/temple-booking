using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using TempleBooking.Api.Data;
using TempleBooking.Api.Models;
using TempleBooking.Api.Services;

namespace TempleBooking.Tests;

public class BookingTests(TestApi api) : IClassFixture<TestApi>
{
    private readonly HttpClient visitor = api.CreateClient();

    private static BookingInput Input(string slotId, string mobile, int people = 2) =>
        new(Guid.NewGuid().ToString(), slotId, "Sample Devotee", mobile, people, false);

    /// <summary>A new festival with one slot, so a test does not depend on the others.</summary>
    private async Task<SlotWithCount> NewSlot(int capacity, bool needsApproval = false, string date = "2026-12-25")
    {
        var admin = await api.TempleAdmin();
        var day = DateOnly.Parse(date);
        var festival = await admin.Post("/api/admin/festivals", new FestivalInput(
            "", FestivalStatus.Published, needsApproval, new Bi("சோதனை", "Test"), new Bi("", ""), [], new Bi("", ""),
            [new FestivalDate(day, true, day.ToDateTime(new TimeOnly(5, 0)))])).Ok<Festival>();
        return await admin.Post("/api/admin/slots", new NewSlotInput(
            festival.Id, day, new TimeOnly(6, 0), new TimeOnly(8, 0), capacity, 5)).Ok<SlotWithCount>();
    }

    [Fact]
    public async Task Booking_takes_places_and_can_be_found_and_cancelled()
    {
        var slot = await NewSlot(10);
        var booking = await visitor.Post("/api/bookings", Input(slot.Id, "9811100001", 3)).Ok<Booking>();
        Assert.Matches("^OAT-[2-9A-Z]{5}$", booking.Ref);
        Assert.Equal(BookingStatus.Confirmed, booking.Status);
        Assert.Equal(3, (await Slots(slot.FestivalId)).Single().Booked);

        var lookup = new BookingLookup(booking.Ref.ToLowerInvariant(), booking.Mobile);
        Assert.Equal(booking.Ref, (await visitor.Post("/api/bookings/find", lookup).Ok<Booking>()).Ref);
        var wrong = lookup with { Mobile = "9811199999" };
        await visitor.Post("/api/bookings/find", wrong).Refused(404, "not_found");

        await visitor.Post("/api/bookings/cancel", lookup).Ok<Booking>();
        Assert.Equal(0, (await Slots(slot.FestivalId)).Single().Booked);
        await visitor.Post("/api/bookings/cancel", lookup).Refused(409, "not_active");
    }

    [Fact]
    public async Task Requests_together_never_take_more_places_than_there_are()
    {
        var slot = await NewSlot(20);
        var sent = Enumerable.Range(0, 60)
            .Select(n => visitor.Post("/api/bookings", Input(slot.Id, $"98222{n:D5}", 1)));
        var answers = await Task.WhenAll(sent);
        Assert.Equal(20, answers.Count(x => (int)x.StatusCode == 201));
        Assert.Equal(40, answers.Count(x => (int)x.StatusCode == 409));
        Assert.Equal(20, (await Slots(slot.FestivalId)).Single().Booked);
    }

    [Fact]
    public async Task Same_key_sent_together_makes_one_booking()
    {
        var slot = await NewSlot(20);
        var input = Input(slot.Id, "9811100002");
        var answers = await Task.WhenAll(
            Enumerable.Range(0, 8).Select(_ => visitor.Post("/api/bookings", input).Ok<Booking>()));
        Assert.Single(answers.Select(x => x.Ref).Distinct());
        Assert.Equal(2, (await Slots(slot.FestivalId)).Single().Booked);
    }

    [Fact]
    public async Task Wrong_details_are_refused()
    {
        var slot = await NewSlot(5);
        var good = Input(slot.Id, "9811100003");
        await Refuse(good with { Mobile = "12345" }, 400, "bad_mobile");
        await Refuse(good with { Mobile = "9811100003\n" }, 400, "bad_mobile");
        await Refuse(good with { Name = " " }, 400, "bad_name");
        await Refuse(good with { Email = "no" }, 400, "bad_email");
        await Refuse(good with { People = 7 }, 400, "bad_people");
        await Refuse(good with { Note = new string('x', 201) }, 400, "too_long");
        await Refuse(good with { SlotId = "none" }, 404, "not_found");
        await visitor.Post("/api/bookings", new { name = "A" }).Refused(400, "required");

        await visitor.Post("/api/bookings", good).Ok<Booking>();
        await Refuse(good with { Key = "another" }, 409, "duplicate_mobile");
        var full = await visitor.Post("/api/bookings", Input(slot.Id, "9811100004", 4)).Refused(409);
        Assert.Equal(("slot_full", "3"), (full.Code, full.Detail));

        async Task Refuse(BookingInput input, int status, string code) =>
            await visitor.Post("/api/bookings", input).Refused(status, code);
    }

    [Fact]
    public async Task Changing_the_time_keeps_the_number_and_moves_the_places()
    {
        var slot = await NewSlot(10);
        var admin = await api.TempleAdmin();
        var later = await admin.Post("/api/admin/slots", new NewSlotInput(
            slot.FestivalId, slot.Date, new TimeOnly(8, 0), new TimeOnly(10, 0), 10, 0)).Ok<SlotWithCount>();
        var booking = await visitor.Post("/api/bookings", Input(slot.Id, "9811100005")).Ok<Booking>();

        var change = new ChangeTimeInput(booking.Ref, booking.Mobile, later.Id);
        var moved = await visitor.Post("/api/bookings/change-time", change).Ok<Booking>();
        Assert.Equal((booking.Ref, later.Id), (moved.Ref, moved.SlotId));
        Assert.Equal([0, 2], (await Slots(slot.FestivalId)).Select(x => x.Booked));
        await visitor.Post("/api/bookings/change-time", change).Refused(400, "same_slot");
    }

    [Fact]
    public async Task Too_late_to_cancel_within_the_last_hours()
    {
        // The clock stands at 18 December 06:40, and 12 hours are needed.
        var slot = await NewSlot(10, date: "2026-12-19");
        var admin = await api.TempleAdmin();
        await admin.Put($"/api/admin/slots/{slot.Id}",
            new SlotInput(new(18, 0), new(20, 0), 10, 5)).Ok<SlotWithCount>();
        var booking = await visitor.Post("/api/bookings", Input(slot.Id, "9811100006")).Ok<Booking>();
        var settings = (await visitor.GetAsync("/api/public/site").Ok<PublicSite>()).Settings;
        await admin.Put("/api/admin/settings", settings with { CancelHours = 48 }).Ok<SiteSettings>();
        var lookup = new BookingLookup(booking.Ref, booking.Mobile);
        var refused = await visitor.Post("/api/bookings/cancel", lookup).Refused(409);
        await admin.Put("/api/admin/settings", settings).Ok<SiteSettings>();
        Assert.Equal("cancel_late", refused.Code);
    }

    [Fact]
    public async Task Approval_check_in_and_second_entry()
    {
        var slot = await NewSlot(10, needsApproval: true, date: "2026-12-18");
        var admin = await api.TempleAdmin();
        var gate = await api.GateStaff();
        // Booking for today has closed, so the day is opened a little longer.
        await admin.Put($"/api/admin/slots/{slot.Id}",
            new SlotInput(new(6, 0), new(20, 0), 10, 5)).Ok<SlotWithCount>();
        var festival = (await admin.GetAsync("/api/admin/festivals")
            .Ok<List<Festival>>()).Single(x => x.Id == slot.FestivalId);
        await admin.Put($"/api/admin/festivals/{festival.Id}", new FestivalInput(
            "", festival.Status, true, festival.Name, festival.Desc, [], festival.Instructions,
            [new FestivalDate(slot.Date, true, new DateTime(2026, 12, 18, 12, 0, 0))])).Ok<Festival>();

        var booking = await visitor.Post("/api/bookings", Input(slot.Id, "9811100007")).Ok<Booking>();
        Assert.Equal(BookingStatus.Pending, booking.Status);
        var gateIn = $"/api/gate/bookings/{booking.Ref}/check-in";
        await gate.Post(gateIn, new CheckInInput(2)).Refused(409, "not_approved");

        await admin.Post($"/api/admin/bookings/{booking.Ref}/decision",
            new DecisionInput(true)).Ok<Booking>();
        await gate.Post(gateIn, new CheckInInput(3)).Refused(400, "bad_people");
        var entered = await gate.Post(gateIn, new CheckInInput(1)).Ok<GateBooking>();
        Assert.Equal((1, "0007"), (entered.Actual, entered.MobileEnd));
        await gate.Post(gateIn, new CheckInInput(1)).Refused(409, "already_in");
        await admin.Post($"/api/admin/bookings/{booking.Ref}/check-in-again",
            new CheckInInput(2)).Ok<Booking>();

        var day = await gate.GetAsync("/api/gate/today").Ok<GateDay>();
        Assert.Equal(2, day.Slots.Single(x => x.Id == slot.Id).Arrived);
    }

    [Fact]
    public async Task Gate_refuses_another_day_and_keeps_the_walk_in_quota()
    {
        var slot = await NewSlot(10);
        var gate = await api.GateStaff();
        var booking = await visitor.Post("/api/bookings", Input(slot.Id, "9811100008")).Ok<Booking>();
        var refused = await gate.Post($"/api/gate/bookings/{booking.Ref}/check-in",
            new CheckInInput(2)).Refused(409);
        Assert.Equal(("other_day", "2026-12-25"), (refused.Code, refused.Detail));
        Assert.Single(await gate.Post("/api/gate/search", new GateSearchInput("9811100008"))
            .Ok<List<GateBooking>>());
        Assert.Single(await gate.Post("/api/gate/search", new GateSearchInput(booking.Ref[4..]))
            .Ok<List<GateBooking>>());

        var walkIns = $"/api/gate/slots/{slot.Id}/walk-ins";
        Assert.Equal(5, (await gate.Post(walkIns, new WalkInInput(5)).Ok<SlotWithCount>()).WalkIns);
        await gate.Post(walkIns, new WalkInInput(1)).Refused(409, "walkin_full");
        await gate.Post(walkIns, new WalkInInput(int.MaxValue)).Refused(409, "walkin_full");
        await gate.Post(walkIns, new WalkInInput(-6)).Refused(400, "bad_people");
    }

    [Fact]
    public async Task Services_keep_their_capacity()
    {
        var admin = await api.TempleAdmin();
        var service = (await admin.GetAsync("/api/admin/services")
            .Ok<List<TempleService>>()).First(x => x.Enabled);
        await admin.Put($"/api/admin/services/{service.Id}", new ServiceInput(
            true, service.Name, service.Desc, service.Contribution, 1, service.Dates)).Ok<TempleService>();
        var input = new ServiceBookingInput("s1", service.Id, service.Dates[0], "Sample", "9811100010");
        var booked = await visitor.Post("/api/service-bookings", input).Ok<ServiceBooking>();
        Assert.Equal(booked.Ref, (await visitor.Post("/api/service-bookings", input)
            .Ok<ServiceBooking>()).Ref);
        var second = input with { Key = "s2", Mobile = "9811100011" };
        await visitor.Post("/api/service-bookings", second).Refused(409, "slot_full");
        var site = await visitor.GetAsync("/api/public/site").Ok<PublicSite>();
        Assert.Equal(0, site.Services.Single(x => x.Id == service.Id).Left[service.Dates[0]]);
    }

    [Fact]
    public async Task Codes_open_the_booking_list_once_and_allow_few_tries()
    {
        var slot = await NewSlot(10);
        await visitor.Post("/api/bookings", Input(slot.Id, "9811100012")).Ok<Booking>();
        using var scope = api.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<TempleDb>();
        var sms = new RememberedSms();
        var codes = ActivatorUtilities.CreateInstance<OneTimeCodes>(scope.ServiceProvider, db, sms);
        await codes.Send("9811100012");
        var right = new CodeLookup("9811100012", sms.Text[..6]);
        Assert.Single(await visitor.Post("/api/bookings/find-by-code", right).Ok<List<Booking>>());
        await visitor.Post("/api/bookings/find-by-code", right).Refused(400, "bad_code");

        await codes.Send("9811100012");
        right = right with { Code = sms.Text[..6] };
        for (var n = 0; n < 5; n++)
            await visitor.Post("/api/bookings/find-by-code", right with { Code = "wrong" }).Refused(400);
        await visitor.Post("/api/bookings/find-by-code", right).Refused(400);
        await codes.Send("9811100012");
        await visitor.Post("/api/bookings/send-code",
            new SendCodeInput("9811100012")).Refused(429, "too_many");
    }

    [Fact]
    public async Task Every_row_says_who_and_when_and_old_details_are_emptied()
    {
        var slot = await NewSlot(10);
        var booking = await visitor.Post("/api/bookings", Input(slot.Id, "9811100013")).Ok<Booking>();
        using var scope = api.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<TempleDb>();
        var clock = scope.ServiceProvider.GetRequiredService<IndiaClock>();
        var row = await db.Bookings.SingleAsync(x => x.Ref == booking.Ref);
        Assert.Equal(("devotee", clock.Now, null), (row.CreatedBy, row.CreatedDate, row.ModifiedBy));
        Assert.Equal("u2", (await db.Slots.SingleAsync(x => x.Id == slot.Id)).CreatedBy);

        var admin = await api.TempleAdmin();
        await admin.Post($"/api/admin/bookings/{booking.Ref}/cancel",
            new CancelInput("Asked by phone")).Ok<Booking>();
        await db.Entry(row).ReloadAsync();
        Assert.Equal(("u2", clock.Now), (row.ModifiedBy, row.ModifiedDate));

        db.ChangeTracker.Clear();
        await db.Bookings.Where(x => x.Ref == booking.Ref)
            .ExecuteUpdateAsync(x => x.SetProperty(b => b.VisitDate, new DateOnly(2026, 1, 1)));
        await NightlyCleanup.CleanUp(db, clock);
        row = await db.Bookings.AsNoTracking().SingleAsync(x => x.Ref == booking.Ref);
        Assert.Equal((null, null, null, 2), (row.Name, row.Mobile, row.CancelReason, row.People));
    }

    [Fact]
    public async Task A_refusal_is_not_logged_as_an_error()
    {
        await visitor.Post("/api/bookings/find", new BookingLookup("OAT-NONE2", "9811100014")).Refused(404, "not_found");
        Assert.DoesNotContain(api.Errors.Lines, line => line.Contains("unhandled") || line.Contains("failed"));
    }

    [Fact]
    public async Task The_cancel_reason_stays_out_of_the_change_log()
    {
        var slot = await NewSlot(10);
        var booking = await visitor.Post("/api/bookings", Input(slot.Id, "9811100015")).Ok<Booking>();
        var admin = await api.TempleAdmin();
        var reason = new CancelInput("Private words");
        await admin.Post($"/api/admin/bookings/{booking.Ref}/cancel", reason).Ok<Booking>();
        using var scope = api.Services.CreateScope();
        var lines = await scope.ServiceProvider.GetRequiredService<TempleDb>().AuditLog.ToListAsync();
        Assert.Contains(lines, x => x.Target == booking.Ref && x.Action == "Booking cancelled");
        Assert.DoesNotContain(lines, x => x.AfterValue.Contains("Private words"));
    }

    [Fact]
    public async Task Moves_and_cancels_together_keep_the_counts_right()
    {
        var slot = await NewSlot(20);
        var admin = await api.TempleAdmin();
        var later = await admin.Post("/api/admin/slots", new NewSlotInput(
            slot.FestivalId, slot.Date, new TimeOnly(8, 0), new TimeOnly(10, 0), 5, 0)).Ok<SlotWithCount>();
        var booked = new List<Booking>();
        for (var n = 0; n < 15; n++)
            booked.Add(await visitor.Post("/api/bookings", Input(slot.Id, $"98333{n:D5}", 1)).Ok<Booking>());

        // Everyone moves to the later time, which has room for five.
        var answers = await Task.WhenAll(booked.Select(x =>
            visitor.Post("/api/bookings/change-time", new ChangeTimeInput(x.Ref, x.Mobile, later.Id))));
        Assert.Equal(5, answers.Count(x => x.IsSuccessStatusCode));
        Assert.All(answers.Where(x => !x.IsSuccessStatusCode), x => Assert.Equal(409, (int)x.StatusCode));
        Assert.Equal([10, 5], (await Slots(slot.FestivalId)).Select(x => x.Booked));
    }

    private Task<List<SlotWithCount>> Slots(string festivalId) =>
        visitor.GetAsync($"/api/public/festivals/{festivalId}/slots").Ok<List<SlotWithCount>>();

    private class RememberedSms : ISmsSender
    {
        public bool IsReady => true;
        public string Text { get; private set; } = "";

        public Task Send(string mobile, string text)
        {
            Text = text;
            return Task.CompletedTask;
        }
    }
}
