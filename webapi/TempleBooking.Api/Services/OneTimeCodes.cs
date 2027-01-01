using System.Security.Cryptography;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using TempleBooking.Api.Data;
using TempleBooking.Api.Security;

namespace TempleBooking.Api.Services;

/// <summary>A code by SMS, for someone who lost the booking number.</summary>
public class OneTimeCodes(TempleDb db, ISmsSender sms, IndiaClock clock, CurrentStaff staff)
{
    private const int MostTries = 5;
    private const int MostCodesInAnHour = 3;
    private static readonly TimeSpan Lifetime = TimeSpan.FromMinutes(5);
    private static readonly PasswordHasher<string> Hasher = new();

    public async Task Send(string mobile)
    {
        Check.Mobile(mobile);
        if (!sms.IsReady) throw new RuleException("sms_off");
        var now = DateTime.UtcNow;
        var anHourAgo = now.AddHours(-1);
        var sentLately = await db.OneTimeCodes.CountAsync(x => x.Mobile == mobile && x.SentAt > anHourAgo);
        if (sentLately >= MostCodesInAnHour) throw new RuleException("too_many");

        var code = RandomNumberGenerator.GetInt32(1_000_000).ToString("D6");
        db.OneTimeCodes.Add(new OneTimeCodeRow
        {
            Mobile = mobile,
            CodeHash = Hasher.HashPassword(mobile, code),
            SentAt = now,
            ExpiresAt = now + Lifetime,
        });
        await db.SaveChangesAsync();
        // No SMS is paid for when there is nothing to find. The answer is the same, so it gives nothing away.
        if (await db.Bookings.AnyAsync(x => x.Mobile == mobile))
            await sms.Send(mobile, $"{code} is your code to see your temple bookings. It works for 5 minutes.");
    }

    /// <summary>Accepts the last code sent to this number, once. Refuses anything else.</summary>
    public async Task Use(string mobile, string code)
    {
        var now = DateTime.UtcNow;
        var latest = await db.OneTimeCodes
            .AsNoTracking()
            .Where(x => x.Mobile == mobile)
            .OrderByDescending(x => x.Id)
            .FirstOrDefaultAsync()
            ?? throw new RuleException("bad_code");
        // The try is counted first, so many guesses sent together cannot pass the limit.
        var counted = await db.OneTimeCodes
            .Where(x => x.Id == latest.Id && x.UsedAt == null && x.ExpiresAt > now && x.Tries < MostTries)
            .ExecuteUpdateAsync(row => row
                .SetProperty(x => x.Tries, x => x.Tries + 1)
                .SetProperty(x => x.ModifiedDate, clock.Now)
                .SetProperty(x => x.ModifiedBy, staff.Id));
        if (counted == 0 || !IsRight(latest, code)) throw new RuleException("bad_code");
        // Only the first of two requests sent together can use the code.
        var used = await db.OneTimeCodes
            .Where(x => x.Id == latest.Id && x.UsedAt == null)
            .ExecuteUpdateAsync(row => row.SetProperty(x => x.UsedAt, now));
        if (used == 0) throw new RuleException("bad_code");
    }

    private static bool IsRight(OneTimeCodeRow sent, string code) =>
        Hasher.VerifyHashedPassword(sent.Mobile, sent.CodeHash, code) != PasswordVerificationResult.Failed;
}
