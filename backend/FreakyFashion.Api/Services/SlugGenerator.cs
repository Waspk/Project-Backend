using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;

namespace FreakyFashion.Api.Services;

/// <summary>Creates URL-friendly slugs, e.g. "Svart T-Shirt" becomes "svart-t-shirt".</summary>
public static partial class SlugGenerator
{
    public static string Slugify(string text)
    {
        // Split letters from their accents (é -> e + ´) and drop the accents.
        // This turns å, ä, ö into a, a, o.
        var normalized = text.Trim().ToLowerInvariant().Normalize(NormalizationForm.FormD);
        var builder = new StringBuilder(normalized.Length);
        foreach (var c in normalized)
        {
            if (CharUnicodeInfo.GetUnicodeCategory(c) != UnicodeCategory.NonSpacingMark)
                builder.Append(c);
        }

        // Anything that is not a-z or 0-9 becomes a dash; repeated dashes collapse to one.
        var slug = NonAlphanumeric().Replace(builder.ToString(), "-").Trim('-');
        return slug.Length > 0 ? slug : "item";
    }

    /// <summary>
    /// Returns a slug that is not used yet. <paramref name="slugExists"/> checks the database;
    /// if "t-shirt" is taken, "t-shirt-2", "t-shirt-3" … are tried.
    /// </summary>
    public static async Task<string> CreateUniqueAsync(string text, Func<string, Task<bool>> slugExists)
    {
        var baseSlug = Slugify(text);
        var slug = baseSlug;
        for (var i = 2; await slugExists(slug); i++)
            slug = $"{baseSlug}-{i}";
        return slug;
    }

    [GeneratedRegex("[^a-z0-9]+")]
    private static partial Regex NonAlphanumeric();
}
