using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace TempleBooking.Api.Data;

/// <summary>Keeps an enum in the database as a small English word, the same word the app uses.</summary>
public class WordConverter<TEnum>() : ValueConverter<TEnum, string>(
    value => value.ToString().ToLowerInvariant(),
    word => Enum.Parse<TEnum>(word, true),
    new ConverterMappingHints(size: 20, unicode: false))
    where TEnum : struct, Enum;
