namespace TempleBooking.Api.Services;

/// <summary>
/// The time in India, whatever time zone the server uses. Clock:FixedNow stops the clock at one moment,
/// so the sample festivals stay in the future during development.
/// </summary>
public class IndiaClock(IConfiguration configuration)
{
    private static readonly TimeSpan IndiaOffset = new(5, 30, 0);
    private readonly DateTime? fixedNow = configuration.GetValue<DateTime?>("Clock:FixedNow");

    public DateTime Now
    {
        get
        {
            var now = fixedNow ?? DateTime.UtcNow + IndiaOffset;
            var wholeSeconds = now.Ticks - now.Ticks % TimeSpan.TicksPerSecond;
            return new DateTime(wholeSeconds, DateTimeKind.Unspecified);
        }
    }

    public DateOnly Today => DateOnly.FromDateTime(Now);
}
