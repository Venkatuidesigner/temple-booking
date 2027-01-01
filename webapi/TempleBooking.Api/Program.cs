using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.FileProviders;
using TempleBooking.Api;
using TempleBooking.Api.Data;
using TempleBooking.Api.Models;
using TempleBooking.Api.Security;
using TempleBooking.Api.Services;

var builder = WebApplication.CreateBuilder(args);
var configuration = builder.Configuration;

// Nothing but a picture is large, and the upload API sets its own limit.
builder.WebHost.ConfigureKestrel(server => server.Limits.MaxRequestBodySize = 256 * 1024);

// SQL Server is the real database. SQLite is a single file, for trying the API without installing one.
builder.Services.AddDbContext<TempleDb>((services, options) =>
{
    var settings = services.GetRequiredService<IConfiguration>();
    var connection = settings.GetConnectionString("Temple");
    if (string.IsNullOrEmpty(connection)) throw new InvalidOperationException("Set ConnectionStrings:Temple.");
    if (settings["Database"] == "Sqlite") options.UseSqlite(connection);
    else options.UseSqlServer(connection, sqlServer => sqlServer.EnableRetryOnFailure());
});

builder.Services.AddScoped<CurrentStaff>();
builder.Services.AddScoped<ChangeLog>();
builder.Services.AddScoped<BookingService>();
builder.Services.AddScoped<FestivalService>();
builder.Services.AddScoped<GateService>();
builder.Services.AddScoped<SiteService>();
builder.Services.AddScoped<PictureService>();
builder.Services.AddScoped<AnnouncementService>();
builder.Services.AddScoped<ServiceBookingService>();
builder.Services.AddScoped<StaffService>();
builder.Services.AddScoped<OneTimeCodes>();
builder.Services.AddScoped<FirstData>();
builder.Services.AddSingleton<IndiaClock>();
builder.Services.AddSingleton<ImageStore>();
builder.Services.AddSingleton<TokenMaker>();
builder.Services.AddSingleton<IPasswordHasher<UserRow>, PasswordHasher<UserRow>>();
builder.Services.AddHostedService<NightlyCleanup>();
if (builder.Environment.IsDevelopment()) builder.Services.AddSingleton<ISmsSender, SmsInTerminal>();
else builder.Services.AddSingleton<ISmsSender, NoSms>();

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer();
builder.Services.AddOptions<JwtBearerOptions>(JwtBearerDefaults.AuthenticationScheme)
    .Configure<TokenMaker>((options, tokens) =>
    {
        options.MapInboundClaims = false;
        options.TokenValidationParameters = tokens.Validation;
    });
builder.Services.AddLimits(configuration);
builder.Services.AddSiteCache(configuration);
builder.Services.AddExceptionHandler<RefusalHandler>();
builder.Services.AddExceptionHandler<ServerErrorHandler>();
builder.Services.AddCors(options => options.AddDefaultPolicy(policy => policy
    .WithOrigins(configuration.GetSection("AllowedOrigins").Get<string[]>() ?? [])
    .AllowAnyHeader()
    .AllowAnyMethod()));

builder.Services
    .AddControllers()
    .AddJsonOptions(options => JsonFormats.Apply(options.JsonSerializerOptions))
    .ConfigureApiBehaviorOptions(options => options.InvalidModelStateResponseFactory = _ =>
        new BadRequestObjectResult(new ApiError("required", "")));
builder.Services.AddSwagger();

var app = builder.Build();

using (var scope = app.Services.CreateScope())
    await scope.ServiceProvider.GetRequiredService<FirstData>().Prepare();
// Made now, so a missing key stops the start and not the first sign-in.
app.Services.GetRequiredService<TokenMaker>();

app.UseForwardedHeaders(new ForwardedHeadersOptions
{
    // The web server on the same machine passes on the visitor's address.
    ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto,
});
app.UseExceptionHandler(_ => { });

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(options =>
    {
        options.DocumentTitle = "Temple booking API";
        options.SwaggerEndpoint("/swagger/v1/swagger.json", "Temple booking API");
        options.DisplayRequestDuration();
        options.EnablePersistAuthorization();
    });
    app.MapGet("/", () => Results.Redirect("/swagger")).ExcludeFromDescription();
}

app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new PhysicalFileProvider(app.Services.GetRequiredService<ImageStore>().Folder),
    RequestPath = ImageStore.Address,
    OnPrepareResponse = file => file.Context.Response.Headers.XContentTypeOptions = "nosniff",
});
app.UseCors();
app.UseAuthentication();
app.UseRateLimiter();
app.UseOutputCache();
app.MapControllers();
app.Run();

/// <summary>Lets the tests start the API.</summary>
public partial class Program;
