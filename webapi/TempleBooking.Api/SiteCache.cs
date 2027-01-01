namespace TempleBooking.Api;

/// <summary>
/// Keeps the public site answer for a few seconds. When booking opens, many people load it in the same
/// moment, and one database read then serves them all. Booking itself always checks the real numbers.
/// </summary>
public static class SiteCache
{
    public const string Policy = "site";

    public static void AddSiteCache(this IServiceCollection services, IConfiguration configuration)
    {
        var seconds = configuration.GetValue("Cache:SiteSeconds", 0);
        services.AddOutputCache(options => options.AddPolicy(Policy, policy =>
        {
            if (seconds > 0) policy.Expire(TimeSpan.FromSeconds(seconds)).SetVaryByHeader("Origin");
            else policy.NoCache();
        }));
    }
}
