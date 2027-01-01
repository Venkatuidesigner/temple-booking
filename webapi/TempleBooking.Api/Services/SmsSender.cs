namespace TempleBooking.Api.Services;

/// <summary>Sends one SMS. Write a class for the SMS company and register it in Program.cs.</summary>
public interface ISmsSender
{
    bool IsReady { get; }
    Task Send(string mobile, string text);
}

/// <summary>Used until an SMS company is connected. The office then finds lost booking numbers.</summary>
public class NoSms : ISmsSender
{
    public bool IsReady => false;
    public Task Send(string mobile, string text) => Task.CompletedTask;
}

/// <summary>Development only: shows the message in the terminal.</summary>
public class SmsInTerminal(ILogger<SmsInTerminal> logger) : ISmsSender
{
    public bool IsReady => true;

    public Task Send(string mobile, string text)
    {
        logger.LogInformation("SMS to {Mobile}: {Text}", mobile, text);
        return Task.CompletedTask;
    }
}
