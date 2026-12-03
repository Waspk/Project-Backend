using FreakyFashion.Api.Data;
using FreakyFashion.Api.Dtos;
using FreakyFashion.Api.Entities;
using FreakyFashion.Api.Extensions;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FreakyFashion.Api.Controllers;

/// <summary>
/// Shopping carts. Visitors don't need to log in: the frontend creates a cart,
/// keeps its id (a GUID) in the browser and uses it for all later cart requests.
/// </summary>
[ApiController]
[Route("api/carts")]
[Produces("application/json")]
public class CartsController(AppDbContext db) : ControllerBase
{
    public const int MaxQuantity = 99;

    /// <summary>Creates a new, empty cart.</summary>
    [HttpPost]
    [ProducesResponseType<CartDto>(StatusCodes.Status201Created)]
    public async Task<ActionResult<CartDto>> CreateCart()
    {
        var now = DateTime.UtcNow;
        var cart = new Cart { Id = Guid.NewGuid(), CreatedAt = now, UpdatedAt = now };
        db.Carts.Add(cart);
        await db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetCart), new { cartId = cart.Id }, cart.ToDto());
    }

    /// <summary>Gets a cart with its items and total.</summary>
    [HttpGet("{cartId:guid}")]
    [ProducesResponseType<CartDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<CartDto>> GetCart(Guid cartId)
    {
        var cart = await LoadCartAsync(cartId);
        return cart is null ? NotFound() : Ok(cart.ToDto());
    }

    /// <summary>Adds a product to the cart. If it is already there, the quantity is increased.</summary>
    [HttpPost("{cartId:guid}/items")]
    [Consumes("application/json")]
    [ProducesResponseType<CartDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<CartDto>> AddItem(Guid cartId, AddCartItemDto dto)
    {
        var cart = await LoadCartAsync(cartId);
        if (cart is null)
            return NotFound();

        var product = await db.Products.FindAsync(dto.ProductId);
        if (product is null)
        {
            ModelState.AddModelError(nameof(dto.ProductId), $"Product {dto.ProductId} does not exist.");
            return ValidationProblem(ModelState);
        }

        var item = cart.Items.FirstOrDefault(i => i.ProductId == dto.ProductId);
        if (item is null)
            cart.Items.Add(new CartItem { Product = product, ProductId = product.Id, Quantity = dto.Quantity });
        else
            item.Quantity = Math.Min(item.Quantity + dto.Quantity, MaxQuantity);

        cart.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync();
        return Ok(cart.ToDto());
    }

    /// <summary>Sets the quantity of a product that is already in the cart.</summary>
    [HttpPut("{cartId:guid}/items/{productId:int}")]
    [Consumes("application/json")]
    [ProducesResponseType<CartDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<CartDto>> UpdateItem(Guid cartId, int productId, UpdateCartItemDto dto)
    {
        var cart = await LoadCartAsync(cartId);
        var item = cart?.Items.FirstOrDefault(i => i.ProductId == productId);
        if (cart is null || item is null)
            return NotFound();

        item.Quantity = dto.Quantity;
        cart.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync();
        return Ok(cart.ToDto());
    }

    /// <summary>Removes a product from the cart and returns the updated cart.</summary>
    [HttpDelete("{cartId:guid}/items/{productId:int}")]
    [ProducesResponseType<CartDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<CartDto>> RemoveItem(Guid cartId, int productId)
    {
        var cart = await LoadCartAsync(cartId);
        var item = cart?.Items.FirstOrDefault(i => i.ProductId == productId);
        if (cart is null || item is null)
            return NotFound();

        cart.Items.Remove(item);
        cart.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync();
        return Ok(cart.ToDto());
    }

    /// <summary>Deletes the whole cart.</summary>
    [HttpDelete("{cartId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeleteCart(Guid cartId)
    {
        var cart = await db.Carts.FindAsync(cartId);
        if (cart is null)
            return NotFound();

        db.Carts.Remove(cart);
        await db.SaveChangesAsync();
        return NoContent();
    }

    private Task<Cart?> LoadCartAsync(Guid cartId) =>
        db.Carts
            .Include(c => c.Items)
            .ThenInclude(i => i.Product)
            .FirstOrDefaultAsync(c => c.Id == cartId);
}
