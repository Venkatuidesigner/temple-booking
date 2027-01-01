using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.Sqlite;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using TempleBooking.Api.Data;
using TempleBooking.Api.Models;

namespace TempleBooking.Tests;

/// <summary>
/// Starts the API on the sample data, with a new database for each test class. It uses SQLite, or SQL Server
/// when TEST_SQLSERVER holds a connection text without a database name.
/// </summary>
public class TestApi : WebApplicationFactory<Program>
{
    private static readonly string? SqlServer = Environment.GetEnvironmentVariable("TEST_SQLSERVER");
    private readonly string name = $"temple-test-{Guid.NewGuid():N}";
    private bool isRemoved;

    private string File => Path.Combine(Path.GetTempPath(), name + ".db");

    /// <summary>Every problem the API wrote to its error log.</summary>
    public ErrorLog Errors { get; } = new();

    public static readonly JsonSerializerOptions Json = MakeJson();

    protected override void ConfigureWebHost(IWebHostBuilder host)
    {
        host.UseEnvironment("Development");
        host.UseSetting("Database", SqlServer is null ? "Sqlite" : "SqlServer");
        host.UseSetting(
            "ConnectionStrings:Temple",
            SqlServer is null ? $"Data Source={File}" : $"{SqlServer};Database={name}");
        host.ConfigureLogging(logging => logging.AddProvider(Errors));
        host.UseSetting("Limits:LookupsPerMinute", "1000");
        host.UseSetting("Limits:SignInsPerMinute", "1000");
    }

    public async Task<HttpClient> SignedIn(string username, string password)
    {
        var client = CreateClient();
        var answer = await client.PostAsJsonAsync("/api/auth/sign-in", new SignInInput(username, password), Json);
        answer.EnsureSuccessStatusCode();
        var result = await answer.Content.ReadFromJsonAsync<SignInResult>(Json);
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", result!.Token);
        return client;
    }

    public Task<HttpClient> SuperAdmin() => SignedIn("kavitha", "Temple@101");
    public Task<HttpClient> TempleAdmin() => SignedIn("murugesan", "Temple@102");
    public Task<HttpClient> GateStaff() => SignedIn("selvi", "Gate@103");

    protected override void Dispose(bool disposing)
    {
        // The test tool calls this twice.
        if (disposing && SqlServer is not null && !isRemoved)
        {
            isRemoved = true;
            using var scope = Services.CreateScope();
            scope.ServiceProvider.GetRequiredService<TempleDb>().Database.EnsureDeleted();
        }
        base.Dispose(disposing);
        SqliteConnection.ClearAllPools();
        System.IO.File.Delete(File);
    }

    private static JsonSerializerOptions MakeJson()
    {
        var options = new JsonSerializerOptions(JsonSerializerDefaults.Web);
        Api.JsonFormats.Apply(options);
        return options;
    }
}

public sealed class ErrorLog : ILoggerProvider, ILogger
{
    public System.Collections.Concurrent.ConcurrentQueue<string> Lines { get; } = new();

    public ILogger CreateLogger(string category) => this;
    public IDisposable? BeginScope<TState>(TState state) where TState : notnull => null;
    public bool IsEnabled(LogLevel level) => level >= LogLevel.Error;
    public void Dispose() { }

    public void Log<TState>(
        LogLevel level, EventId id, TState state, Exception? problem, Func<TState, Exception?, string> format)
    {
        if (IsEnabled(level)) Lines.Enqueue(format(state, problem));
    }
}

public static class Answers
{
    public static async Task<T> Ok<T>(this Task<HttpResponseMessage> sent)
    {
        var answer = await sent;
        var text = await answer.Content.ReadAsStringAsync();
        Assert.True(answer.IsSuccessStatusCode, $"{(int)answer.StatusCode}: {text}");
        return JsonSerializer.Deserialize<T>(text, TestApi.Json)!;
    }

    /// <summary>Checks that the request was refused with this status and code.</summary>
    public static async Task Refused(this Task<HttpResponseMessage> sent, int status, string code) =>
        Assert.Equal(code, (await sent.Refused(status)).Code);

    /// <summary>Checks the status and returns the error.</summary>
    public static async Task<ApiError> Refused(this Task<HttpResponseMessage> sent, int status)
    {
        var answer = await sent;
        var text = await answer.Content.ReadAsStringAsync();
        Assert.True(status == (int)answer.StatusCode, $"{(int)answer.StatusCode}: {text}");
        return JsonSerializer.Deserialize<ApiError>(text, TestApi.Json)!;
    }

    public static Task<HttpResponseMessage> Post(this HttpClient client, string address, object body) =>
        client.PostAsJsonAsync(address, body, TestApi.Json);

    public static Task<HttpResponseMessage> Put(this HttpClient client, string address, object body) =>
        client.PutAsJsonAsync(address, body, TestApi.Json);

    public static Task<HttpResponseMessage> Patch(this HttpClient client, string address, object body) =>
        client.PatchAsJsonAsync(address, body, TestApi.Json);
}
