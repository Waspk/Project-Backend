namespace FreakyFashion.Api.Entities;

public class Product
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public string? Description { get; set; }
    public decimal Price { get; set; }
    public string? Image { get; set; }
    public required string UrlSlug { get; set; }

    public ICollection<Category> Categories { get; set; } = new List<Category>();
}
