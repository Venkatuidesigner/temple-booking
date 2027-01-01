using System.Threading.RateLimiting;
using TempleBooking.Api.Models;

namespace TempleBooking.Api.Security;

/// <summary>Limits tries from one address, so booking numbers and passwords cannot be guessed.</summary>
public static class Limits
{
    public const string Lookup = "lookup";
    public const string SignIn = "sign-in";

    public static void AddLimits(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddRateLimiter(options =>
        {
            // Many phones can share one address of a mobile network, so looking up a booking allows more.
            AddPolicy(Lookup, configuration.GetValue("Limits:LookupsPerMinute", 30));
            AddPolicy(SignIn, configuration.GetValue("Limits:SignInsPerMinute", 10));
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.OnRejected = async (context, stop) =>
                await context.HttpContext.Response.WriteAsJsonAsync(new ApiError("too_many", ""), stop);

            void AddPolicy(string name, int perMinute) =>
                options.AddPolicy(name, request => RateLimitPartition.GetFixedWindowLimiter(
                    partitionKey: request.Connection.RemoteIpAddress?.ToString() ?? "",
                    factory: _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = perMinute,
                        Window = TimeSpan.FromMinutes(1),
                    }));
        });
    }
}
