using System.Globalization;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace TempleBooking.Api;

/// <summary>The JSON the app reads: 06:00 for a time and 2026-12-20T06:00 for a date with time.</summary>
public static class JsonFormats
{
    public static void Apply(JsonSerializerOptions options)
    {
        options.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
        options.DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull;
        // A missing or empty field is refused instead of quietly becoming 0 or false.
        options.RespectRequiredConstructorParameters = true;
        options.RespectNullableAnnotations = true;
        options.Converters.Add(new JsonStringEnumConverter(JsonNamingPolicy.CamelCase, allowIntegerValues: false));
        options.Converters.Add(new ShortTime());
        options.Converters.Add(new ShortDateTime());
    }

    private class ShortTime : JsonConverter<TimeOnly>
    {
        private static readonly string[] Formats = ["HH:mm", "HH:mm:ss"];

        public override TimeOnly Read(ref Utf8JsonReader reader, Type type, JsonSerializerOptions options) =>
            TimeOnly.TryParseExact(
                reader.GetString(), Formats, CultureInfo.InvariantCulture, DateTimeStyles.None, out var time)
                ? time
                : throw new JsonException();

        public override void Write(Utf8JsonWriter writer, TimeOnly time, JsonSerializerOptions options) =>
            writer.WriteStringValue(time.ToString(Formats[0], CultureInfo.InvariantCulture));
    }

    private class ShortDateTime : JsonConverter<DateTime>
    {
        private static readonly string[] Formats = ["yyyy-MM-dd'T'HH:mm", "yyyy-MM-dd'T'HH:mm:ss"];

        public override DateTime Read(ref Utf8JsonReader reader, Type type, JsonSerializerOptions options) =>
            DateTime.TryParseExact(
                reader.GetString(), Formats, CultureInfo.InvariantCulture, DateTimeStyles.None, out var time)
                ? time
                : throw new JsonException();

        public override void Write(Utf8JsonWriter writer, DateTime time, JsonSerializerOptions options) =>
            writer.WriteStringValue(time.ToString(Formats[0], CultureInfo.InvariantCulture));
    }
}
