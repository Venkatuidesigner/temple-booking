namespace TempleBooking.Api.Services;

/// <summary>A rule said no. The code goes to the app, which shows its own Tamil or English text for it.</summary>
public class RuleException(string code, object? detail = null) : Exception(code)
{
    private static readonly Dictionary<string, int> OtherStatuses = new()
    {
        ["sign_in"] = 401,
        ["signed_out"] = 401,
        ["switched_off"] = 403,
        ["not_allowed"] = 403,
        ["not_found"] = 404,
        ["slot_full"] = 409,
        ["slot_closed"] = 409,
        ["duplicate_mobile"] = 409,
        ["cancel_late"] = 409,
        ["not_active"] = 409,
        ["already_in"] = 409,
        ["not_approved"] = 409,
        ["other_day"] = 409,
        ["walkin_full"] = 409,
        ["below_booked"] = 409,
        ["slot_overlap"] = 409,
        ["picture_used"] = 409,
        ["username_taken"] = 409,
        ["role_used"] = 409,
        ["role_name"] = 409,
        ["too_many"] = 429,
        ["sms_off"] = 503,
    };

    public string Code { get; } = code;

    public string Detail { get; } = detail switch
    {
        null => "",
        DateTime time => time.ToString("yyyy-MM-dd'T'HH:mm"),
        DateOnly date => date.ToString("yyyy-MM-dd"),
        _ => detail.ToString() ?? "",
    };

    public int Status => OtherStatuses.GetValueOrDefault(Code, 400);
}
