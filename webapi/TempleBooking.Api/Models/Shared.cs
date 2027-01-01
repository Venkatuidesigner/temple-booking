using System.ComponentModel.DataAnnotations.Schema;

namespace TempleBooking.Api.Models;

/// <summary>A text in Tamil and English.</summary>
[ComplexType]
public record Bi(string Ta, string En)
{
    public bool IsFilled() => !string.IsNullOrWhiteSpace(Ta) && !string.IsNullOrWhiteSpace(En);
}

/// <summary>Why a request was refused. The app shows its own text for the code.</summary>
/// <param name="Code">Such as slot_full or not_found.</param>
/// <param name="Detail">A number or a date for the message, such as the places left.</param>
public record ApiError(string Code, string Detail);
