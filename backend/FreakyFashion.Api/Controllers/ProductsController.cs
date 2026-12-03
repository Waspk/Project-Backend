using FreakyFashion.Api.Data;
using FreakyFashion.Api.Dtos;
using FreakyFashion.Api.Entities;
using FreakyFashion.Api.Extensions;
using FreakyFashion.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.JsonPatch.SystemTextJson;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FreakyFashion.Api.Controllers;

[ApiController]
[Route("api/products")]
[Produces("application/json")]
public class ProductsController(AppDbContext db) : ControllerBase
{
    public const int MaxPageSize = 100;

    /// <summary>Gets a page of products, or the product with a given URL slug.</summary>
    /// <param name="page">Page number, starting at 1.</param>
    /// <param name="pageSize">Number of products per page (1–100).</param>
    /// <param name="slug">If given, returns a list with the matching product (0 or 1 items) and ignores paging.</param>
    /// <remarks>The total number of products is returned in the X-Total-Count header.</remarks>
    [HttpGet]
    [ProducesResponseType<IEnumerable<ProductDto>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<IEnumerable<ProductDto>>> GetProducts(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10,
        [FromQuery] string? slug = null)
    {
        if (slug is not null)
        {
            // Slug lookup always answers 200 OK with a list: empty if nothing matched.
            var matches = await db.Products
                .Where(p => p.UrlSlug == slug)
                .Select(p => new ProductDto(p.Id, p.Name, p.Description, p.Price, p.Image, p.UrlSlug))
                .ToListAsync();
            return Ok(matches);
        }

        if (page < 1)
            ModelState.AddModelError(nameof(page), "page must be 1 or greater.");
        if (pageSize < 1 || pageSize > MaxPageSize)
            ModelState.AddModelError(nameof(pageSize), $"pageSize must be between 1 and {MaxPageSize}.");
        if (!ModelState.IsValid)
            return ValidationProblem(ModelState);

        var totalCount = await db.Products.CountAsync();
        Response.Headers["X-Total-Count"] = totalCount.ToString();

        var products = await db.Products
            .OrderBy(p => p.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(p => new ProductDto(p.Id, p.Name, p.Description, p.Price, p.Image, p.UrlSlug))
            .ToListAsync();

        return Ok(products);
    }

    /// <summary>Gets a product by id.</summary>
    [HttpGet("{id:int}")]
    [ProducesResponseType<ProductDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ProductDto>> GetProduct(int id)
    {
        var product = await db.Products.FindAsync(id);
        return product is null ? NotFound() : Ok(product.ToDto());
    }

    /// <summary>Creates a product. Requires a valid JWT.</summary>
    [HttpPost]
    [Authorize]
    [Consumes("application/json")]
    [ProducesResponseType<ProductDto>(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<ProductDto>> CreateProduct(CreateProductDto dto)
    {
        var categories = new List<Category>();
        if (dto.CategoryIds is { Count: > 0 })
        {
            var ids = dto.CategoryIds.Distinct().ToList();
            categories = await db.Categories.Where(c => ids.Contains(c.Id)).ToListAsync();
            var missing = ids.Except(categories.Select(c => c.Id)).ToList();
            if (missing.Count > 0)
            {
                ModelState.AddModelError("categories", $"Unknown category id(s): {string.Join(", ", missing)}.");
                return ValidationProblem(ModelState);
            }
        }

        var product = new Product
        {
            Name = dto.Name.Trim(),
            Description = dto.Description,
            Price = dto.Price,
            Image = dto.Image,
            UrlSlug = await CreateUniqueSlugAsync(dto.Name),
            Categories = categories,
        };

        db.Products.Add(product);
        await db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetProduct), new { id = product.Id }, product.ToDto());
    }

    /// <summary>Updates a product with a JSON Patch document. Requires a valid JWT.</summary>
    /// <remarks>
    /// Every field except the id can be changed: /name, /description, /price, /image.
    /// The URL slug is regenerated when the name changes, so the full product is returned.
    /// Example body: [{ "op": "replace", "path": "/description", "value": "Lorem ipsum dolor" }]
    /// </remarks>
    [HttpPatch("{id:int}")]
    [Authorize]
    [Consumes("application/json-patch+json", "application/json")]
    [ProducesResponseType<ProductDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ProductDto>> UpdateProduct(int id, JsonPatchDocument<UpdateProductDto> patch)
    {
        var product = await db.Products.FindAsync(id);
        if (product is null)
            return NotFound();

        // 1. Copy the current values to a DTO, 2. apply the patch to the DTO,
        // 3. validate the result, 4. copy the values back to the entity.
        var dto = product.ToUpdateDto();
        patch.ApplyTo(dto, error => ModelState.AddModelError(error.Operation?.path ?? "patch", error.ErrorMessage));
        if (!ModelState.IsValid || !TryValidateModel(dto))
            return ValidationProblem(ModelState);

        var newName = dto.Name.Trim();
        if (newName != product.Name)
        {
            product.Name = newName;
            product.UrlSlug = await CreateUniqueSlugAsync(newName, product.Id);
        }
        product.Description = dto.Description;
        product.Price = dto.Price;
        product.Image = dto.Image;

        await db.SaveChangesAsync();
        return Ok(product.ToDto());
    }

    /// <summary>Deletes a product. Requires a valid JWT.</summary>
    [HttpDelete("{id:int}")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeleteProduct(int id)
    {
        var product = await db.Products.FindAsync(id);
        if (product is null)
            return NotFound();

        db.Products.Remove(product);
        await db.SaveChangesAsync();
        return NoContent();
    }

    private Task<string> CreateUniqueSlugAsync(string name, int? excludeId = null) =>
        SlugGenerator.CreateUniqueAsync(name, slug =>
            db.Products.AnyAsync(p => p.UrlSlug == slug && p.Id != excludeId));
}
