using FreakyFashion.Api.Dtos;
using FreakyFashion.Api.Entities;

namespace FreakyFashion.Api.Extensions;

/// <summary>Converts entities to DTOs so that entities are never exposed by the API.</summary>
public static class MappingExtensions
{
    public static ProductDto ToDto(this Product product) => new(
        product.Id,
        product.Name,
        product.Description,
        product.Price,
        product.Image,
        product.UrlSlug);

    public static CategoryDto ToDto(this Category category) => new(
        category.Id,
        category.Name,
        category.Image,
        category.UrlSlug,
        category.Products.OrderBy(p => p.Name).Select(p => p.ToDto()).ToList());

    public static CartDto ToDto(this Cart cart)
    {
        var items = cart.Items
            .OrderBy(i => i.Product.Name)
            .Select(i => new CartItemDto(i.Product.ToDto(), i.Quantity, i.Product.Price * i.Quantity))
            .ToList();

        return new CartDto(cart.Id, items, items.Sum(i => i.Quantity), items.Sum(i => i.LineTotal));
    }

    public static UpdateProductDto ToUpdateDto(this Product product) => new()
    {
        Name = product.Name,
        Description = product.Description,
        Price = product.Price,
        Image = product.Image,
    };

    public static UpdateCategoryDto ToUpdateDto(this Category category) => new()
    {
        Name = category.Name,
        Image = category.Image,
    };
}
