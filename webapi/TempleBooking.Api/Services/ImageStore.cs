namespace TempleBooking.Api.Services;

/// <summary>Keeps uploaded images in a folder next to the API, or in the one set as Uploads:Folder.</summary>
public class ImageStore(IWebHostEnvironment environment, IConfiguration configuration)
{
    public const int MostBytes = 3 * 1024 * 1024;
    public const string Address = "/uploads";

    public string Folder { get; } =
        Directory.CreateDirectory(
            Path.Combine(environment.ContentRootPath, configuration["Uploads:Folder"] ?? "uploads")).FullName;

    public async Task<string> Save(IFormFile file)
    {
        if (file.Length is 0 or > MostBytes) throw new RuleException("bad_image");
        using var memory = new MemoryStream();
        await file.CopyToAsync(memory);
        var bytes = memory.ToArray();
        // The first bytes show what the file really is. The name it came with can say anything.
        var ending = EndingOf(bytes) ?? throw new RuleException("bad_image");
        var name = Guid.NewGuid().ToString("N") + ending;
        await File.WriteAllBytesAsync(Path.Combine(Folder, name), bytes);
        return $"{Address}/{name}";
    }

    private static string? EndingOf(ReadOnlySpan<byte> bytes)
    {
        if (bytes.StartsWith(new byte[] { 0xFF, 0xD8, 0xFF })) return ".jpg";
        if (bytes.StartsWith(new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A })) return ".png";
        var isWebp = bytes.Length > 12 && bytes.StartsWith("RIFF"u8) && bytes[8..].StartsWith("WEBP"u8);
        return isWebp ? ".webp" : null;
    }
}
