using System.ComponentModel.DataAnnotations;

namespace FreakyFashion.Api.Dtos;

public record CartDto(
    Guid Id,
    IReadOnlyList<CartItemDto> Items,
    int ItemCount,
    decimal Total);

public record CartItemDto(
    ProductDto Product,
    int Quantity,
    decimal LineTotal);

/// <summary>Body for POST /api/carts/{cartId}/items.</summary>
public class AddCartItemDto
{
    [Range(1, int.MaxValue)]
    public int ProductId { get; set; }

    [Range(1, 99)]
    public int Quantity { get; set; } = 1;
}

/// <summary>Body for PUT /api/carts/{cartId}/items/{productId}.</summary>
public class UpdateCartItemDto
{
    [Range(1, 99)]
    public int Quantity { get; set; }
}
