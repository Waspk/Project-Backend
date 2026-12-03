namespace FreakyFashion.Api.Entities;

/// <summary>
/// A shopping cart. Carts are anonymous: the frontend stores the cart id
/// (a GUID that is hard to guess) and sends it with every cart request.
/// </summary>
public class Cart
{
    public Guid Id { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }

    public ICollection<CartItem> Items { get; set; } = new List<CartItem>();
}
