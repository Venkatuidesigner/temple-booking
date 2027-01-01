using Microsoft.EntityFrameworkCore;
using TempleBooking.Api.Data;

namespace TempleBooking.Api.Services;

/// <summary>
/// Once a day, empties the personal details of old bookings, as the privacy page promises.
/// The rows stay, so reports keep their totals.
/// </summary>
public class NightlyCleanup(IServiceScopeFactory scopes, ILogger<NightlyCleanup> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stop)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromDays(1));
        do
        {
            try
            {
                using var scope = scopes.CreateScope();
                await CleanUp(
                    scope.ServiceProvider.GetRequiredService<TempleDb>(),
                    scope.ServiceProvider.GetRequiredService<IndiaClock>());
            }
            catch (Exception problem) when (problem is not OperationCanceledException)
            {
                logger.LogError(problem, "The daily clean-up failed. It runs again tomorrow.");
            }
        } while (await timer.WaitForNextTickAsync(stop));
    }

    public static async Task CleanUp(TempleDb db, IndiaClock clock)
    {
        var settings = await db.Settings.AsNoTracking().SingleAsync();
        var keepFrom = clock.Today.AddDays(-settings.RetentionDays);
        await db.Bookings
            .Where(x => x.VisitDate < keepFrom && x.Mobile != null)
            .ExecuteUpdateAsync(row => row
                .SetProperty(x => x.Name, (string?)null)
                .SetProperty(x => x.Mobile, (string?)null)
                .SetProperty(x => x.Email, (string?)null)
                .SetProperty(x => x.Note, (string?)null)
                .SetProperty(x => x.CancelReason, (string?)null)
                .SetProperty(x => x.ModifiedDate, clock.Now)
                .SetProperty(x => x.ModifiedBy, "system"));
        await db.ServiceBookings
            .Where(x => x.ServiceDate < keepFrom && x.Mobile != null)
            .ExecuteUpdateAsync(row => row
                .SetProperty(x => x.Name, (string?)null)
                .SetProperty(x => x.Mobile, (string?)null)
                .SetProperty(x => x.ModifiedDate, clock.Now)
                .SetProperty(x => x.ModifiedBy, "system"));
        var yesterday = DateTime.UtcNow.AddDays(-1);
        await db.OneTimeCodes.Where(x => x.SentAt < yesterday).ExecuteDeleteAsync();
    }
}
