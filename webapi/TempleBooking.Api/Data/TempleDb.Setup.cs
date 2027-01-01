using System.Linq.Expressions;
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TempleBooking.Api.Models;

namespace TempleBooking.Api.Data;

/// <summary>The columns, lengths and links of each table. After a change here, make a new migration.</summary>
public partial class TempleDb
{
    private const int IdLength = 40;

    protected override void ConfigureConventions(ModelConfigurationBuilder conventions)
    {
        // Every status and area is kept as a small English word, such as "checkedin".
        conventions.Properties<BookingStatus>().HaveConversion<WordConverter<BookingStatus>>();
        conventions.Properties<ServiceBookingStatus>().HaveConversion<WordConverter<ServiceBookingStatus>>();
        conventions.Properties<FestivalStatus>().HaveConversion<WordConverter<FestivalStatus>>();
        conventions.Properties<Area>().HaveConversion<WordConverter<Area>>();
        // Times are kept to the second.
        conventions.Properties<DateTime>().HavePrecision(0);
        conventions.Properties<TimeOnly>().HavePrecision(0);
    }

    protected override void OnModelCreating(ModelBuilder model)
    {
        SetUpSite(model);
        SetUpStaff(model);
        SetUpFestivals(model);
        SetUpBookings(model);
        SetUpServices(model);
        SetUpAnnouncements(model);
        SetUpLogAndCodes(model);
        SetUpTracking(model);
        UseSnakeCase(model);
    }

    private static void SetUpSite(ModelBuilder model)
    {
        model.Entity<TempleRow>(table =>
        {
            table.ToTable("temple", t => t.HasCheckConstraint("ck_temple_one_row", "id = 1"));
            table.Property(x => x.Id).ValueGeneratedNever();
            BothLanguages(table, x => x.Name, 120);
            BothLanguages(table, x => x.Place, 120);
            BothLanguages(table, x => x.Deity, 2000);
            BothLanguages(table, x => x.History, 4000);
            BothLanguages(table, x => x.Address, 300);
            table.Property(x => x.Phone).HasMaxLength(20).IsUnicode(false);
            table.Property(x => x.MapUrl).HasMaxLength(500);
            table.HasMany(x => x.Hours).WithOne().HasForeignKey(x => x.TempleId);
        });
        model.Entity<TempleHoursRow>(table =>
        {
            table.ToTable("temple_hours", t =>
                t.HasCheckConstraint("ck_temple_hours_order", "to_time > from_time"));
            BothLanguages(table, x => x.Label, 60);
        });
        model.Entity<SettingsRow>(table =>
        {
            table.ToTable("settings", t =>
            {
                t.HasCheckConstraint("ck_settings_one_row", "id = 1");
                t.HasCheckConstraint(
                    "ck_settings_numbers",
                    "max_people >= 1 AND cancel_hours >= 0 AND retention_days >= 1");
            });
            table.Property(x => x.Id).ValueGeneratedNever();
        });
    }

    private static void SetUpStaff(ModelBuilder model)
    {
        model.Entity<RoleRow>(table =>
        {
            table.ToTable("roles");
            ShortId(table.Property(x => x.Id));
            table.Property(x => x.NameTa).HasMaxLength(60);
            table.Property(x => x.NameEn).HasMaxLength(60);
            table.HasIndex(x => x.NameTa)
                .IsUnique()
                .HasFilter("is_active = 1")
                .HasDatabaseName("ux_roles_name_ta");
            table.HasIndex(x => x.NameEn)
                .IsUnique()
                .HasFilter("is_active = 1")
                .HasDatabaseName("ux_roles_name_en");
            table.HasMany(x => x.Areas).WithOne().HasForeignKey(x => x.RoleId);
        });
        model.Entity<RoleAreaRow>(table =>
        {
            table.ToTable("role_areas", t => t.HasCheckConstraint("ck_role_areas_area", OneOf<Area>("area")));
            table.HasKey(x => new { x.RoleId, x.Area });
            ShortId(table.Property(x => x.RoleId));
        });
        model.Entity<UserRow>(table =>
        {
            table.ToTable("users");
            ShortId(table.Property(x => x.Id));
            ShortId(table.Property(x => x.RoleId));
            table.Property(x => x.Name).HasMaxLength(80);
            table.Property(x => x.Username).HasMaxLength(30).IsUnicode(false);
            table.Property(x => x.PasswordHash).HasMaxLength(200).IsUnicode(false);
            table.Property(x => x.PhotoUrl).HasMaxLength(300);
            table.HasIndex(x => x.Username).IsUnique().HasDatabaseName("ux_users_username");
            table.HasOne(x => x.Role)
                .WithMany()
                .HasForeignKey(x => x.RoleId)
                .OnDelete(DeleteBehavior.Restrict);
        });
    }

    private static void SetUpFestivals(ModelBuilder model)
    {
        model.Entity<PictureRow>(table =>
        {
            table.ToTable("pictures");
            ShortId(table.Property(x => x.Id));
            BothLanguages(table, x => x.Name, 60);
            table.Property(x => x.FileUrl).HasMaxLength(300);
            table.Property(x => x.Credit).HasMaxLength(80);
        });
        model.Entity<FestivalRow>(table =>
        {
            table.ToTable("festivals", t =>
                t.HasCheckConstraint("ck_festivals_status", OneOf<FestivalStatus>("status")));
            ShortId(table.Property(x => x.Id));
            ShortId(table.Property(x => x.PictureId));
            BothLanguages(table, x => x.Name, 120);
            BothLanguages(table, x => x.Description, 1000);
            BothLanguages(table, x => x.Instructions, 1000);
            table.HasOne<PictureRow>()
                .WithMany()
                .HasForeignKey(x => x.PictureId)
                .OnDelete(DeleteBehavior.Restrict);
            table.HasMany(x => x.Activities).WithOne().HasForeignKey(x => x.FestivalId);
            table.HasMany(x => x.Dates)
                .WithOne()
                .HasForeignKey(x => x.FestivalId)
                .OnDelete(DeleteBehavior.Restrict);
        });
        model.Entity<FestivalActivityRow>(table =>
        {
            table.ToTable("festival_activities");
            table.HasKey(x => new { x.FestivalId, x.Position });
            ShortId(table.Property(x => x.FestivalId));
            BothLanguages(table, x => x.Text, 200);
        });
        model.Entity<FestivalDateRow>(table =>
        {
            table.ToTable("festival_dates");
            table.HasKey(x => new { x.FestivalId, x.VisitDate });
            ShortId(table.Property(x => x.FestivalId));
        });

        model.Entity<SlotRow>(table =>
        {
            table.ToTable("slots", t =>
            {
                t.HasCheckConstraint("ck_slots_order", "end_time > start_time");
                t.HasCheckConstraint("ck_slots_capacity", "capacity >= 1");
                t.HasCheckConstraint("ck_slots_walk_ins", "walk_ins >= 0 AND walk_ins <= walk_in_quota");
            });
            ShortId(table.Property(x => x.Id));
            ShortId(table.Property(x => x.FestivalId));
            table.Ignore(x => x.StartsAt).Ignore(x => x.EndsAt);
            table.HasOne(x => x.Festival)
                .WithMany()
                .HasForeignKey(x => x.FestivalId)
                .OnDelete(DeleteBehavior.Restrict);
            table.HasOne<FestivalDateRow>()
                .WithMany()
                .HasForeignKey(x => new { x.FestivalId, x.VisitDate })
                .OnDelete(DeleteBehavior.Restrict);
        });
    }

    private static void SetUpBookings(ModelBuilder model)
    {
        model.Entity<BookingRow>(table =>
        {
            table.ToTable("bookings", t =>
            {
                t.HasCheckConstraint("ck_bookings_status", OneOf<BookingStatus>("status"));
                t.HasCheckConstraint("ck_bookings_people", "people >= 1");
                t.HasCheckConstraint("ck_bookings_came", "people_came >= 1 AND people_came <= people");
            });
            table.HasKey(x => x.Ref);
            table.Property(x => x.Ref).HasMaxLength(12).IsUnicode(false);
            ShortId(table.Property(x => x.RequestKey));
            ShortId(table.Property(x => x.SlotId));
            ShortId(table.Property(x => x.FestivalId));
            table.Property(x => x.Name).HasMaxLength(80);
            MobileNumber(table.Property(x => x.Mobile));
            table.Property(x => x.Email).HasMaxLength(120);
            table.Property(x => x.Note).HasMaxLength(200);
            table.Property(x => x.CancelReason).HasMaxLength(200);
            table.HasOne(x => x.Slot)
                .WithMany()
                .HasForeignKey(x => x.SlotId)
                .OnDelete(DeleteBehavior.Restrict);
            table.HasIndex(x => x.RequestKey).IsUnique().HasDatabaseName("ux_bookings_request_key");
            table.HasIndex(x => new { x.FestivalId, x.VisitDate, x.Mobile })
                .IsUnique()
                .HasFilter("status IN ('pending', 'confirmed', 'checkedin') AND mobile IS NOT NULL")
                .HasDatabaseName("ux_bookings_one_active");
            // The counts of people are read from this index alone, without opening the rows.
            table.HasIndex(x => new { x.SlotId, x.Status })
                .IncludeProperties(x => new { x.People, x.PeopleCame })
                .HasDatabaseName("ix_bookings_slot");
            table.HasIndex(x => new { x.VisitDate, x.Status })
                .IncludeProperties(x => new { x.FestivalId, x.SlotId, x.People, x.PeopleCame })
                .HasDatabaseName("ix_bookings_day");
            table.HasIndex(x => x.Mobile).HasDatabaseName("ix_bookings_mobile");
        });
    }

    private static void SetUpServices(ModelBuilder model)
    {
        model.Entity<ServiceRow>(table =>
        {
            table.ToTable("services", t =>
                t.HasCheckConstraint("ck_services_numbers", "contribution >= 0 AND capacity >= 1"));
            ShortId(table.Property(x => x.Id));
            BothLanguages(table, x => x.Name, 120);
            BothLanguages(table, x => x.Description, 1000);
            table.Property(x => x.Contribution).HasPrecision(10, 2);
            table.HasMany(x => x.Dates).WithOne().HasForeignKey(x => x.ServiceId);
        });
        model.Entity<ServiceDateRow>(table =>
        {
            table.ToTable("service_dates");
            table.HasKey(x => new { x.ServiceId, x.ServiceDate });
            ShortId(table.Property(x => x.ServiceId));
        });
        model.Entity<ServiceBookingRow>(table =>
        {
            table.ToTable("service_bookings", t =>
                t.HasCheckConstraint("ck_service_bookings_status", OneOf<ServiceBookingStatus>("status")));
            table.HasKey(x => x.Ref);
            table.Property(x => x.Ref).HasMaxLength(12).IsUnicode(false);
            ShortId(table.Property(x => x.RequestKey));
            ShortId(table.Property(x => x.ServiceId));
            table.Property(x => x.Name).HasMaxLength(80);
            MobileNumber(table.Property(x => x.Mobile));
            table.HasOne<ServiceDateRow>()
                .WithMany()
                .HasForeignKey(x => new { x.ServiceId, x.ServiceDate })
                .OnDelete(DeleteBehavior.Restrict);
            table.HasIndex(x => x.RequestKey).IsUnique().HasDatabaseName("ux_service_bookings_request_key");
            table.HasIndex(x => new { x.ServiceId, x.ServiceDate, x.Mobile })
                .IsUnique()
                .HasFilter("status = 'confirmed' AND mobile IS NOT NULL")
                .HasDatabaseName("ux_service_bookings_one_active");
            table.HasIndex(x => new { x.ServiceId, x.ServiceDate, x.Status })
                .HasDatabaseName("ix_service_bookings_day");
        });
    }

    private static void SetUpAnnouncements(ModelBuilder model)
    {
        model.Entity<AnnouncementRow>(table =>
        {
            table.ToTable("announcements");
            ShortId(table.Property(x => x.Id));
            BothLanguages(table, x => x.Text, 500);
        });
    }

    private static void SetUpLogAndCodes(ModelBuilder model)
    {
        model.Entity<AuditRow>(table =>
        {
            table.ToTable("audit_log");
            table.Property(x => x.Who).HasMaxLength(80);
            table.Property(x => x.Action).HasMaxLength(60);
            table.Property(x => x.Target).HasMaxLength(200);
            table.HasIndex(x => x.CreatedDate).HasDatabaseName("ix_audit_log_created_date");
        });
        model.Entity<OneTimeCodeRow>(table =>
        {
            table.ToTable("one_time_codes");
            MobileNumber(table.Property(x => x.Mobile));
            table.Property(x => x.CodeHash).HasMaxLength(200).IsUnicode(false);
            table.HasIndex(x => new { x.Mobile, x.SentAt }).HasDatabaseName("ix_one_time_codes_mobile");
        });
    }

    /// <summary>The columns from TrackedRow, which every table has.</summary>
    private static void SetUpTracking(ModelBuilder model)
    {
        foreach (var table in model.Model.GetEntityTypes())
        {
            ShortId(model.Entity(table.ClrType).Property(nameof(TrackedRow.CreatedBy)));
            ShortId(model.Entity(table.ClrType).Property(nameof(TrackedRow.ModifiedBy)));
        }
    }

    private static void ShortId(PropertyBuilder property)
    {
        property.Metadata.SetMaxLength(IdLength);
        property.Metadata.SetIsUnicode(false);
    }

    private static void MobileNumber(PropertyBuilder property)
    {
        property.Metadata.SetMaxLength(10);
        property.Metadata.SetIsUnicode(false);
        property.Metadata.SetIsFixedLength(true);
    }

    /// <summary>A Tamil and an English column, such as name_ta and name_en.</summary>
    private static void BothLanguages<T>(
        EntityTypeBuilder<T> table, Expression<Func<T, Bi?>> field, int length)
        where T : class =>
        table.ComplexProperty(field, text =>
        {
            text.Property(x => x.Ta).HasMaxLength(length);
            text.Property(x => x.En).HasMaxLength(length);
        });

    private static void UseSnakeCase(ModelBuilder model)
    {
        foreach (var table in model.Model.GetEntityTypes())
        {
            foreach (var column in table.GetProperties())
                column.SetColumnName(SnakeCase(column.Name));
            foreach (var text in table.GetComplexProperties())
                foreach (var column in text.ComplexType.GetProperties())
                    column.SetColumnName($"{SnakeCase(text.Name)}_{SnakeCase(column.Name)}");
        }
    }

    /// <summary>The database accepts only the words of the enum, such as 'draft' or 'published'.</summary>
    private static string OneOf<TEnum>(string column) where TEnum : struct, Enum
    {
        var words = Enum.GetNames<TEnum>().Select(name => $"'{name.ToLowerInvariant()}'");
        return $"{column} IN ({string.Join(", ", words)})";
    }

    /// <summary>Turns VisitDate into visit_date.</summary>
    private static string SnakeCase(string name) => WordStart().Replace(name, "_$0").ToLowerInvariant();

    [GeneratedRegex("(?<!^)[A-Z]")]
    private static partial Regex WordStart();
}
