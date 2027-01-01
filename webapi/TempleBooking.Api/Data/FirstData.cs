using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using TempleBooking.Api.Models;
using TempleBooking.Api.Security;
using TempleBooking.Api.Services;

namespace TempleBooking.Api.Data;

/// <summary>Creates the tables and puts in what the API cannot start without.</summary>
public partial class FirstData(
    TempleDb db,
    IConfiguration configuration,
    IHostEnvironment environment,
    IPasswordHasher<UserRow> hasher,
    CurrentStaff staff)
{
    public async Task Prepare()
    {
        if (db.Database.IsSqlServer()) await db.Database.MigrateAsync();
        else await db.Database.EnsureCreatedAsync();

        if (await db.Roles.AnyAsync()) return;
        staff.IsSystem = true;
        AddBuiltInRoles();
        var folder = configuration["SampleData:Folder"];
        if (environment.IsDevelopment() && !string.IsNullOrEmpty(folder))
            AddSampleData(Path.Combine(environment.ContentRootPath, folder));
        else
            AddEmptySite();
        await db.SaveChangesAsync();
    }

    private void AddBuiltInRoles()
    {
        var all = Enum.GetValues<Area>();
        Add("super", "தலைமை நிர்வாகி", "Super administrator", all);
        Add("admin", "கோயில் நிர்வாகி", "Temple administrator", all.Where(x => x != Area.Roles));
        Add("staff", "நுழைவாயில் பணியாளர்", "Gate staff", [Area.Gate]);

        void Add(string id, string nameTa, string nameEn, IEnumerable<Area> areas) => db.Roles.Add(new RoleRow
        {
            Id = id,
            NameTa = nameTa,
            NameEn = nameEn,
            BuiltIn = true,
            Areas = areas.Select(area => new RoleAreaRow { RoleId = id, Area = area }).ToList(),
        });
    }

    /// <summary>A real site starts with one super administrator. The rest is added in the app.</summary>
    private void AddEmptySite()
    {
        var username = configuration["FirstAdmin:Username"];
        var password = configuration["FirstAdmin:Password"];
        if (string.IsNullOrEmpty(username) || string.IsNullOrEmpty(password))
            throw new InvalidOperationException(
                "Set FirstAdmin:Username and FirstAdmin:Password for the first start.");
        Check.Username(username);
        Check.Password(password);
        db.Temple.Add(new TempleRow { Name = new Bi("ஸ்ரீ ரங்கநாதர் திருக்கோயில்", "Sri Ranganathar Temple") });
        db.Settings.Add(new SettingsRow());
        AddUser(
            id: NewId.For("u"),
            name: configuration["FirstAdmin:Name"] ?? username,
            username: username,
            role: StaffService.SuperRole,
            active: true,
            password: password);
    }

    private void AddUser(string id, string name, string username, string role, bool active, string password)
    {
        var user = new UserRow
        {
            Id = id,
            Name = name,
            Username = username,
            RoleId = role,
            IsActive = active,
        };
        user.PasswordHash = hasher.HashPassword(user, password);
        db.Users.Add(user);
    }
}
