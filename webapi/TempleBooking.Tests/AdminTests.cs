using System.Net.Http.Headers;
using System.Text.Json;
using TempleBooking.Api.Models;

namespace TempleBooking.Tests;

public class AdminTests(TestApi api) : IClassFixture<TestApi>
{
    private readonly HttpClient visitor = api.CreateClient();

    [Fact]
    public async Task Swagger_lists_every_api()
    {
        var swagger = await visitor.GetAsync("/swagger/v1/swagger.json").Ok<JsonElement>();
        var apis = swagger.GetProperty("paths").EnumerateObject().SelectMany(x => x.Value.EnumerateObject()).ToList();
        Assert.Equal(56, apis.Count);
        Assert.All(apis, x => Assert.True(x.Value.TryGetProperty("summary", out _), x.Value.ToString()));
        Assert.All(apis, x => Assert.Contains(
            x.Value.GetProperty("responses").EnumerateObject(), answer => answer.Name.StartsWith('2')));
        var withLock = apis.Count(x => x.Value.TryGetProperty("security", out _));
        Assert.Equal(39, withLock);
    }

    [Fact]
    public async Task Every_staff_api_refuses_a_visitor()
    {
        var swagger = await visitor.GetAsync("/swagger/v1/swagger.json").Ok<JsonElement>();
        foreach (var path in swagger.GetProperty("paths").EnumerateObject())
            foreach (var api in path.Value.EnumerateObject().Where(x => x.Value.TryGetProperty("security", out _)))
            {
                var address = path.Name
                    .Replace("{date}", "2026-12-20")
                    .Replace("{id}", "x")
                    .Replace("{bookingRef}", "x");
                var request = new HttpRequestMessage(new HttpMethod(api.Name), address);
                await visitor.SendAsync(request).Refused(401, "signed_out");
            }
    }

    [Fact]
    public async Task Gate_staff_can_open_only_the_gate()
    {
        var gate = await api.GateStaff();
        await gate.GetAsync("/api/gate/today").Ok<GateDay>();
        foreach (var list in new[] { "bookings", "festivals", "slots", "users", "roles", "pictures", "services" })
            await gate.GetAsync($"/api/admin/{list}").Refused(403, "not_allowed");
    }

    [Theory]
    [InlineData("festivals")]
    [InlineData("slots")]
    [InlineData("pictures")]
    [InlineData("services")]
    [InlineData("announcements")]
    [InlineData("temple")]
    [InlineData("settings")]
    public async Task Each_public_list_is_the_same_as_in_the_whole_site(string list)
    {
        var site = await visitor.GetAsync("/api/public/site").Ok<JsonElement>();
        var alone = await visitor.GetAsync($"/api/public/{list}").Ok<JsonElement>();
        Assert.Equal(site.GetProperty(list).GetRawText(), alone.GetRawText());
    }

    [Fact]
    public async Task Public_site_hides_what_is_not_public()
    {
        var admin = await api.TempleAdmin();
        var draft = await admin.Post("/api/admin/festivals", Festival("Hidden", "2026-12-28")).Ok<Festival>();
        var slot = await admin.Post("/api/admin/slots", new NewSlotInput(
            draft.Id, new(2026, 12, 28), new(6, 0), new(8, 0), 10, 0)).Ok<SlotWithCount>();
        var text = await visitor.GetStringAsync("/api/public/site")
            + await visitor.GetStringAsync("/api/public/festivals")
            + await visitor.GetStringAsync("/api/public/slots");
        Assert.DoesNotContain(draft.Id, text);
        Assert.DoesNotContain(slot.Id, text);
        Assert.DoesNotContain("\"mobile\"", text);
        Assert.DoesNotContain("kavitha", text);
        Assert.Contains("\"start\":\"06:00\"", text);
    }

    [Fact]
    public async Task Festival_days_slots_and_emergency_stop()
    {
        var admin = await api.TempleAdmin();
        var festival = await admin.Post("/api/admin/festivals",
            Festival("Days", "2026-12-29", "2026-12-30")).Ok<Festival>();
        var address = $"/api/admin/festivals/{festival.Id}";
        var slot = new NewSlotInput(festival.Id, new(2026, 12, 29), new(6, 0), new(8, 0), 10, 0);
        var saved = await admin.Post("/api/admin/slots", slot).Ok<SlotWithCount>();
        await admin.Post("/api/admin/slots",
            slot with { Start = new(7, 0), End = new(9, 0) }).Refused(409, "slot_overlap");
        await admin.Post("/api/admin/slots", slot with { End = new(5, 0) }).Refused(400, "bad_time");
        Assert.False((await admin.Patch($"/api/admin/slots/{saved.Id}/open", new OpenInput(false))
            .Ok<SlotWithCount>()).Open);

        var repeated = Festival("Days", "2026-12-29", "2026-12-29");
        await admin.Put(address, repeated).Refused(400, "date_exists");

        // A day taken out hides its slots, and comes back without them.
        await admin.Put(address, Festival("Days", "2026-12-30")).Ok<Festival>();
        Assert.DoesNotContain(await admin.GetAsync("/api/admin/slots")
            .Ok<List<SlotWithCount>>(), x => x.Id == saved.Id);
        var back = await admin.Put(address, Festival("Days", "2026-12-29", "2026-12-30")).Ok<Festival>();
        Assert.Equal(2, back.Dates.Count);

        await admin.Patch($"{address}/dates/2026-12-30", new OpenInput(false)).Ok<Festival>();
        var stop = new StopInput(new Bi("நிறுத்தம்", "Stopped"));
        var stopped = await admin.Post($"{address}/dates/2026-12-29/emergency-stop", stop).Ok<StopResult>();
        Assert.All(stopped.Festival.Dates, x => Assert.False(x.Open));
        Assert.True(stopped.Announcement.Urgent);
    }

    [Fact]
    public async Task A_day_with_bookings_cannot_be_taken_out()
    {
        var admin = await api.TempleAdmin();
        var margazhi = (await admin.GetAsync("/api/admin/festivals")
            .Ok<List<Festival>>()).Single(x => x.Id == "margazhi");
        var input = new FestivalInput(
            margazhi.Art, margazhi.Status, margazhi.NeedsApproval, margazhi.Name, margazhi.Desc,
            margazhi.Activities, margazhi.Instructions, margazhi.Dates.Skip(1).ToList());
        await admin.Put("/api/admin/festivals/margazhi", input).Refused(409, "below_booked");
    }

    [Fact]
    public async Task People_manage_only_roles_that_open_less_than_their_own()
    {
        var super = await api.SuperAdmin();
        var admin = await api.TempleAdmin();
        var user = new UserInput("New Person", "new.person", "staff", true, null, "Secret@123");
        var saved = await admin.Post("/api/admin/users", user).Ok<User>();
        await admin.Post("/api/admin/users", user).Refused(409, "username_taken");
        foreach (var role in new[] { "admin", "super" })
            await admin.Post("/api/admin/users",
                user with { Username = "other", Role = role }).Refused(403, "not_allowed");
        await super.Post("/api/admin/users",
            user with { Username = "other", Role = "super" }).Refused(403, "not_allowed");

        // The temple administrator cannot change the super administrator, or switch off themselves.
        var kavitha = new UserInput("Kavitha R", "kavitha", "super", true, null, "Stolen@123");
        await admin.Put("/api/admin/users/u1", kavitha).Refused(403, "not_allowed");
        var me = new UserInput("Murugesan P", "murugesan", "admin", false);
        await admin.Put("/api/admin/users/u2", me).Refused(403, "not_allowed");
        await admin.Post("/api/admin/roles",
            new RoleInput(new Bi("அ", "A"), [Area.Gate])).Refused(403, "not_allowed");

        // Switching someone off ends their token at once.
        var person = await api.SignedIn("new.person", "Secret@123");
        await person.GetAsync("/api/auth/me").Ok<SignedInUser>();
        await admin.Put($"/api/admin/users/{saved.Id}",
            user with { Active = false, Password = null }).Ok<User>();
        await person.GetAsync("/api/auth/me").Refused(401, "signed_out");
        var signIn = new SignInInput("new.person", "Secret@123");
        await visitor.Post("/api/auth/sign-in", signIn).Refused(403, "switched_off");
        await visitor.Post("/api/auth/sign-in", signIn with { Password = "x" }).Refused(401, "sign_in");
    }

    [Fact]
    public async Task Custom_roles_are_checked_and_can_be_made_again()
    {
        var super = await api.SuperAdmin();
        var input = new RoleInput(new Bi("நூலகம்", "Library"), [Area.Pictures, Area.Roles]);
        var role = await super.Post("/api/admin/roles", input).Ok<Role>();
        Assert.Equal([Area.Pictures], role.Areas);
        await super.Post("/api/admin/roles", input).Refused(409, "role_name");
        await super.Put($"/api/admin/roles/{role.Id}", input with { Areas = [] }).Refused(400, "role_areas");
        var changed = await super.Put($"/api/admin/roles/{role.Id}",
            input with { Areas = [Area.Notices] }).Ok<Role>();
        Assert.Equal([Area.Notices], changed.Areas);

        var user = await super.Post("/api/admin/users",
            new UserInput("Libby", "libby", role.Id, true, null, "Secret@123")).Ok<User>();
        var libby = await api.SignedIn("libby", "Secret@123");
        await libby.GetAsync("/api/admin/announcements").Ok<List<Announcement>>();
        await libby.GetAsync("/api/admin/pictures").Refused(403);
        await super.DeleteAsync($"/api/admin/roles/{role.Id}").Refused(409, "role_used");
        await super.Put($"/api/admin/users/{user.Id}",
            new UserInput("Libby", "libby", "staff", true)).Ok<User>();
        Assert.Equal(204, (int)(await super.DeleteAsync($"/api/admin/roles/{role.Id}")).StatusCode);
        await super.Post("/api/admin/roles", input).Ok<Role>();
        await super.DeleteAsync("/api/admin/roles/staff").Refused(404, "not_found");
    }

    [Fact]
    public async Task Changing_the_password_ends_older_tokens()
    {
        var arun = await api.SignedIn("arun", "Gate@104");
        const string address = "/api/auth/change-password";
        await arun.Post(address, new ChangePasswordInput("x", "Better@123")).Refused(400, "password_wrong");
        await arun.Post(address, new ChangePasswordInput("Gate@104", "short")).Refused(400, "bad_password");
        var changed = await arun.Post(address, new ChangePasswordInput("Gate@104", "Better@123"));
        Assert.Equal(204, (int)changed.StatusCode);
        await arun.GetAsync("/api/auth/me").Refused(401, "signed_out");
        await api.SignedIn("arun", "Better@123");
    }

    [Fact]
    public async Task Pictures_upload_change_and_remove()
    {
        var admin = await api.TempleAdmin();
        byte[] png = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0, 0];
        var url = (await admin.PostAsync("/api/admin/uploads", File(png)).Ok<UploadResult>()).Url;
        Assert.EndsWith(".png", url);
        Assert.Equal(png, await visitor.GetByteArrayAsync(url));
        System.IO.File.Delete(Path.Combine(AppFolder(), "uploads", Path.GetFileName(url)));
        await admin.PostAsync("/api/admin/uploads", File("<script>"u8.ToArray())).Refused(400, "bad_image");

        var input = new PictureInput(new Bi("படம்", "Picture"), url, "Sample", true);
        var picture = await admin.Post("/api/admin/pictures", input).Ok<Picture>();
        await admin.Put($"/api/admin/pictures/{picture.Id}", input with { Credit = "Other" }).Ok<Picture>();
        Assert.Equal(204, (int)(await admin.DeleteAsync($"/api/admin/pictures/{picture.Id}")).StatusCode);
        await admin.DeleteAsync($"/api/admin/pictures/{picture.Id}").Refused(404);
        await admin.DeleteAsync("/api/admin/pictures/lamp").Refused(409, "picture_used");

        static MultipartFormDataContent File(byte[] bytes)
        {
            var content = new ByteArrayContent(bytes);
            content.Headers.ContentType = new MediaTypeHeaderValue("image/png");
            return new MultipartFormDataContent { { content, "file", "picture.png" } };
        }
    }

    [Fact]
    public async Task Temple_details_settings_and_announcements()
    {
        var admin = await api.TempleAdmin();
        var site = await visitor.GetAsync("/api/public/site").Ok<PublicSite>();
        var oneHour = site.Temple.Hours.Take(1).ToList();
        var temple = await admin.Put("/api/admin/temple", site.Temple with { Hours = oneHour }).Ok<Temple>();
        Assert.Single(temple.Hours);
        Assert.Single((await visitor.GetAsync("/api/public/site").Ok<PublicSite>()).Temple.Hours);
        await admin.Put("/api/admin/temple", temple with { Phone = "12" }).Refused(400, "bad_phone");
        await admin.Put("/api/admin/temple", temple with { MapUrl = "x" }).Refused(400, "bad_link");
        await admin.Put("/api/admin/settings", site.Settings with { MaxPeople = 0 }).Refused(400, "required");

        var input = new AnnouncementInput(new(2026, 12, 18), true, false, new Bi("செய்தி", "News"));
        var notice = await admin.Post("/api/admin/announcements", input).Ok<Announcement>();
        await admin.Put($"/api/admin/announcements/{notice.Id}",
            input with { Active = false }).Ok<Announcement>();
        var shown = (await visitor.GetAsync("/api/public/site").Ok<PublicSite>()).Announcements;
        Assert.DoesNotContain(shown, x => x.Id == notice.Id);
        Assert.Empty(await admin.GetAsync("/api/admin/service-bookings").Ok<List<ServiceBooking>>());
    }

    [Fact]
    public async Task One_username_asked_for_twice_together_goes_to_one_person()
    {
        var admin = await api.TempleAdmin();
        var user = new UserInput("Twin", "twin", "staff", true, null, "Secret@123");
        var answers = await Task.WhenAll(
            Enumerable.Range(0, 6).Select(_ => admin.Post("/api/admin/users", user)));
        Assert.Equal(1, answers.Count(x => (int)x.StatusCode == 201));
        Assert.Equal(5, answers.Count(x => (int)x.StatusCode == 409));
    }

    private string AppFolder() =>
        ((Microsoft.AspNetCore.Hosting.IWebHostEnvironment)api.Services.GetService(
            typeof(Microsoft.AspNetCore.Hosting.IWebHostEnvironment))!).ContentRootPath;

    private static FestivalInput Festival(string name, params string[] dates) => new(
        "", FestivalStatus.Draft, false, new Bi("சோதனை", name), new Bi("", ""), [new Bi("அ", "A")], new Bi("", ""),
        dates.Select(x => new FestivalDate(DateOnly.Parse(x), true, DateTime.Parse(x))).ToList());
}
