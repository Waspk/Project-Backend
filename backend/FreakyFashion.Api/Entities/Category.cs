namespace FreakyFashion.Api.Entities;

public class Category
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public string? Image { get; set; }
    public required string UrlSlug { get; set; }

    public ICollection<Product> Products { get; set; } = new List<Product>();
}
