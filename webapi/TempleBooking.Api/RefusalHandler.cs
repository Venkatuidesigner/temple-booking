using Microsoft.AspNetCore.Diagnostics;
using TempleBooking.Api.Models;
using TempleBooking.Api.Services;

namespace TempleBooking.Api;

/// <summary>
/// Answers when a rule says no. That is a normal day at the temple, so it is not written to the error log.
/// Everything else goes on to ServerErrorHandler.
/// </summary>
public class RefusalHandler : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext context, Exception problem, CancellationToken stop)
    {
        if (problem is not RuleException refused) return false;
        context.Response.StatusCode = refused.Status;
        await context.Response.WriteAsJsonAsync(new ApiError(refused.Code, refused.Detail), stop);
        return true;
    }
}

/// <summary>Logs a real fault, and tells the visitor nothing about the inside of the server.</summary>
public class ServerErrorHandler(ILogger<ServerErrorHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext context, Exception problem, CancellationToken stop)
    {
        logger.LogError(problem, "{Method} {Path} failed", context.Request.Method, context.Request.Path);
        context.Response.StatusCode = StatusCodes.Status500InternalServerError;
        await context.Response.WriteAsJsonAsync(new ApiError("server_error", ""), stop);
        return true;
    }
}
