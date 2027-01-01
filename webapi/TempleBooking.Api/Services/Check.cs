using System.Text.RegularExpressions;
using TempleBooking.Api.Models;

namespace TempleBooking.Api.Services;

/// <summary>Checks on what people type. The app has the same checks in webUI/src/app/core/rules.ts.</summary>
public static partial class Check
{
    public const int PasswordLength = 8;

    public static void Person(string name, string mobile, string? email = null)
    {
        if (name.Trim().Length < 2) throw new RuleException("bad_name");
        Mobile(mobile);
        if (!string.IsNullOrEmpty(email) && !EmailPattern().IsMatch(email)) throw new RuleException("bad_email");
    }

    public static void Mobile(string mobile)
    {
        if (!MobilePattern().IsMatch(mobile)) throw new RuleException("bad_mobile");
    }

    public static void Username(string username)
    {
        if (!UsernamePattern().IsMatch(username)) throw new RuleException("bad_username");
    }

    public static void Password(string? password)
    {
        if (password is null || password.Length < PasswordLength) throw new RuleException("bad_password");
    }

    public static void Filled(params Bi[] texts)
    {
        if (!texts.All(text => text.IsFilled())) throw new RuleException("required");
    }

    public static void Filled(string text)
    {
        if (string.IsNullOrWhiteSpace(text)) throw new RuleException("required");
    }

    public static void Temple(Temple temple)
    {
        Filled(temple.Name, temple.Place, temple.Address, temple.Deity, temple.History);
        Filled(temple.Hours.Select(x => x.Label).ToArray());
        if (temple.Hours.Count == 0) throw new RuleException("required");
        if (temple.Hours.Any(x => x.To <= x.From)) throw new RuleException("bad_time");
        // Temple offices often have a landline, so this is looser than the mobile check.
        var digits = temple.Phone.Count(char.IsAsciiDigit);
        if (!PhonePattern().IsMatch(temple.Phone.Trim()) || digits is < 8 or > 13)
            throw new RuleException("bad_phone");
        if (!LinkPattern().IsMatch(temple.MapUrl.Trim())) throw new RuleException("bad_link");
    }

    [GeneratedRegex(@"\A[6-9][0-9]{9}\z")]
    private static partial Regex MobilePattern();

    [GeneratedRegex(@"\A[^\s@]+@[^\s@]+\.[^\s@]+\z")]
    private static partial Regex EmailPattern();

    [GeneratedRegex(@"\A[a-z0-9._-]{3,30}\z")]
    private static partial Regex UsernamePattern();

    [GeneratedRegex(@"\A\+?[0-9 -]+\z")]
    private static partial Regex PhonePattern();

    [GeneratedRegex(@"\Ahttps://\S+\.\S+\z")]
    private static partial Regex LinkPattern();
}
