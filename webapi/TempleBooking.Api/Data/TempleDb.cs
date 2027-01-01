using Microsoft.Data.SqlClient;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using TempleBooking.Api.Models;
using TempleBooking.Api.Security;
using TempleBooking.Api.Services;

namespace TempleBooking.Api.Data;

/// <summary>
/// The tables, and how they are saved. TempleDb.Setup.cs has the columns, lengths and links of each table.
/// </summary>
public partial class TempleDb(DbContextOptions<TempleDb> options, IndiaClock clock, CurrentStaff staff)
    : DbContext(options)
{
    public DbSet<TempleRow> Temple => Set<TempleRow>();
    public DbSet<TempleHoursRow> TempleHours => Set<TempleHoursRow>();
    public DbSet<SettingsRow> Settings => Set<SettingsRow>();
    public DbSet<RoleRow> Roles => Set<RoleRow>();
    public DbSet<RoleAreaRow> RoleAreas => Set<RoleAreaRow>();
    public DbSet<UserRow> Users => Set<UserRow>();
    public DbSet<PictureRow> Pictures => Set<PictureRow>();
    public DbSet<FestivalRow> Festivals => Set<FestivalRow>();
    public DbSet<FestivalActivityRow> FestivalActivities => Set<FestivalActivityRow>();
    public DbSet<FestivalDateRow> FestivalDates => Set<FestivalDateRow>();
    public DbSet<SlotRow> Slots => Set<SlotRow>();
    public DbSet<BookingRow> Bookings => Set<BookingRow>();
    public DbSet<ServiceRow> Services => Set<ServiceRow>();
    public DbSet<ServiceDateRow> ServiceDates => Set<ServiceDateRow>();
    public DbSet<ServiceBookingRow> ServiceBookings => Set<ServiceBookingRow>();
    public DbSet<AnnouncementRow> Announcements => Set<AnnouncementRow>();
    public DbSet<AuditRow> AuditLog => Set<AuditRow>();
    public DbSet<OneTimeCodeRow> OneTimeCodes => Set<OneTimeCodeRow>();

    /// <summary>
    /// Runs the work and saves it as one step. Nothing is kept when a rule refuses.
    /// SQL Server sometimes stops one of two changes that wait for each other (a deadlock). Then the work
    /// runs again from the start, so it must not do anything outside the database, such as sending an SMS.
    /// </summary>
    /// <param name="whenDuplicate">The error code when a unique index refuses the row.</param>
    public async Task<T> InOneStep<T>(Func<Task<T>> work, string? whenDuplicate = null)
    {
        try
        {
            return await Database.CreateExecutionStrategy().ExecuteAsync(async () =>
            {
                ChangeTracker.Clear();
                await using var transaction = await Database.BeginTransactionAsync();
                var result = await work();
                await SaveChangesAsync();
                await transaction.CommitAsync();
                return result;
            });
        }
        catch (DbUpdateException problem) when (whenDuplicate is not null && IsDuplicate(problem))
        {
            throw new RuleException(whenDuplicate);
        }
    }

    /// <summary>True when a unique index refused the row, because two requests came together.</summary>
    public static bool IsDuplicate(DbUpdateException problem) => problem.InnerException switch
    {
        SqlException sqlServer => sqlServer.Number is 2601 or 2627,
        SqliteException sqlite => sqlite.SqliteExtendedErrorCode is 1555 or 2067,
        _ => false,
    };

    public override Task<int> SaveChangesAsync(bool acceptAllChanges, CancellationToken stop = default)
    {
        FillTracking();
        CheckLengths();
        return base.SaveChangesAsync(acceptAllChanges, stop);
    }

    /// <summary>Writes who made or changed each row, and when.</summary>
    private void FillTracking()
    {
        foreach (var row in ChangeTracker.Entries<TrackedRow>())
        {
            if (row.State == EntityState.Added)
            {
                if (row.Entity.CreatedDate == default) row.Entity.CreatedDate = clock.Now;
                row.Entity.CreatedBy = staff.Id;
            }
            else if (row.State == EntityState.Modified)
            {
                row.Entity.ModifiedDate = clock.Now;
                row.Entity.ModifiedBy = staff.Id;
            }
        }
    }

    /// <summary>A text that does not fit its column is refused with a clear answer, not a database error.</summary>
    private void CheckLengths()
    {
        var saved = ChangeTracker.Entries().Where(x => x.State is EntityState.Added or EntityState.Modified);
        foreach (var row in saved)
        {
            var texts = row.Properties.Concat(row.ComplexProperties.SelectMany(x => x.Properties));
            foreach (var text in texts)
            {
                var longest = text.Metadata.GetMaxLength();
                if (text.CurrentValue is string value && value.Length > longest)
                    throw new RuleException("too_long", longest);
            }
        }
    }

    // Each lock makes a second request wait until the first has saved.
    // They read a column that is in no index, so SQL Server must lock the row itself. With only the id it
    // could lock just an index, and two different locks on the same slot would not see each other.
    // SQLite, used only for development, already lets one change run at a time.

    public Task LockSlot(string id) =>
        Lock($"SELECT is_open FROM slots WITH (UPDLOCK, HOLDLOCK) WHERE id = {id}");

    public Task LockSlotsOfFestival(string festivalId) =>
        Lock($"SELECT is_open FROM slots WITH (UPDLOCK, HOLDLOCK) WHERE festival_id = {festivalId}");

    public Task LockBooking(string bookingRef) =>
        Lock($"SELECT needs_help FROM bookings WITH (UPDLOCK, HOLDLOCK) WHERE ref = {bookingRef}");

    public Task LockService(string id) =>
        Lock($"SELECT capacity FROM services WITH (UPDLOCK, HOLDLOCK) WHERE id = {id}");

    /// <summary>The values in the text become SQL parameters, so they are safe.</summary>
    private async Task Lock(FormattableString sql)
    {
        if (Database.IsSqlServer()) await Database.ExecuteSqlAsync(sql);
    }
}
