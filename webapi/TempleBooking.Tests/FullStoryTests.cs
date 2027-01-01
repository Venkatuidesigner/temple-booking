using TempleBooking.Api.Models;

namespace TempleBooking.Tests;

/// <summary>One visit from beginning to end, in the order people really use the website.</summary>
public class FullStoryTests(TestApi api) : IClassFixture<TestApi>
{
    [Fact]
    public async Task From_a_new_festival_to_the_gate_and_the_office_list()
    {
        var office = await api.TempleAdmin();
        var devotee = api.CreateClient();
        var gate = await api.GateStaff();
        var today = new DateOnly(2026, 12, 18);

        // The office adds a picture, a festival for today that needs approval, and two times.
        var picture = await office.Post("/api/admin/pictures", new PictureInput(
            new Bi("படம்", "Picture"), "images/night.jpg", "Sample")).Ok<Picture>();
        var draft = new FestivalInput(
            picture.Id, FestivalStatus.Draft, true, new Bi("சோதனை விழா", "Test festival"), new Bi("", ""),
            [new Bi("வழிபாடு", "Worship")], new Bi("", ""),
            [new FestivalDate(today, true, today.ToDateTime(new TimeOnly(10, 0)))]);
        var festival = await office.Post("/api/admin/festivals", draft).Ok<Festival>();
        var morning = await AddSlot(9, 11);
        var noon = await AddSlot(11, 13);

        // Devotees see it only after it is published.
        Assert.DoesNotContain((await Site()).Festivals, x => x.Id == festival.Id);
        await office.Put($"/api/admin/festivals/{festival.Id}",
            draft with { Status = FestivalStatus.Published }).Ok<Festival>();
        var site = await Site();
        Assert.Contains(site.Festivals, x => x.Id == festival.Id);
        Assert.Contains(site.Pictures, x => x.Id == picture.Id);

        // A devotee books for four. Moving within the last 12 hours is too late, so the office allows it for now.
        var booking = await devotee.Post("/api/bookings", new BookingInput(
            "story-1", morning.Id, "Sample Devotee", "9833300001", 4, true, "sample@example.com"))
                .Ok<Booking>();
        Assert.Equal(BookingStatus.Pending, booking.Status);
        var change = new ChangeTimeInput(booking.Ref, booking.Mobile, noon.Id);
        await devotee.Post("/api/bookings/change-time", change).Refused(409, "cancel_late");
        await office.Put("/api/admin/settings", site.Settings with { CancelHours = 1 }).Ok<SiteSettings>();
        await devotee.Post("/api/bookings/change-time", change).Ok<Booking>();
        Assert.Equal(4, (await Site()).Slots.Single(x => x.Id == noon.Id).Booked);

        // The office approves it, and the devotee sees that.
        var waiting = await office.GetAsync($"/api/admin/bookings?festivalId={festival.Id}&status=pending")
            .Ok<List<Booking>>();
        Assert.Equal(booking.Ref, Assert.Single(waiting).Ref);
        await office.Post($"/api/admin/bookings/{booking.Ref}/decision",
            new DecisionInput(true)).Ok<Booking>();
        var mine = await devotee.Post("/api/bookings/find",
            new BookingLookup(booking.Ref, booking.Mobile)).Ok<Booking>();
        Assert.Equal(BookingStatus.Confirmed, mine.Status);

        // At the gate three of the four come, and two people walk in.
        var found = await gate.Post("/api/gate/search",
            new GateSearchInput(booking.Ref)).Ok<List<GateBooking>>();
        Assert.True(Assert.Single(found).Assist);
        await gate.Post($"/api/gate/bookings/{booking.Ref}/check-in", new CheckInInput(3)).Ok<GateBooking>();
        await gate.Post($"/api/gate/slots/{noon.Id}/walk-ins", new WalkInInput(2)).Ok<SlotWithCount>();
        var day = await gate.GetAsync("/api/gate/today").Ok<GateDay>();
        var slot = day.Slots.Single(x => x.Id == noon.Id);
        Assert.Equal((4, 3, 2), (slot.Booked, slot.Arrived, slot.WalkIns));
        Assert.Equal(booking.Ref, day.Arrivals[0].Ref);

        // The office list has everything the reports need, and the visit can no longer be cancelled.
        var visit = Assert.Single(await office.GetAsync($"/api/admin/bookings?festivalId={festival.Id}")
            .Ok<List<Booking>>());
        Assert.Equal((BookingStatus.CheckedIn, 4, 3), (visit.Status, visit.People, visit.Actual));
        var lookup = new BookingLookup(booking.Ref, booking.Mobile);
        await devotee.Post("/api/bookings/cancel", lookup).Refused(409, "not_active");

        Task<PublicSite> Site() => devotee.GetAsync("/api/public/site").Ok<PublicSite>();

        Task<SlotWithCount> AddSlot(int start, int end) =>
            office.Post("/api/admin/slots", new NewSlotInput(
                festival.Id, today, new TimeOnly(start, 0), new TimeOnly(end, 0), 10, 5)).Ok<SlotWithCount>();
    }
}
