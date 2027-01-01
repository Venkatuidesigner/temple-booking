using TempleBooking.Api.Data;

namespace TempleBooking.Api.Security;

/// <summary>Who is behind this request.</summary>
public class CurrentStaff
{
    /// <summary>Empty for a devotee, who never signs in.</summary>
    public UserRow? User { get; set; }

    /// <summary>True when the API itself makes the change, such as the first data.</summary>
    public bool IsSystem { get; set; }

    /// <summary>Goes into created_by and modified_by.</summary>
    public string Id => User?.Id ?? (IsSystem ? "system" : "devotee");
}
