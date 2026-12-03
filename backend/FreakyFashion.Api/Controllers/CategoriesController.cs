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
[Route("api/categories")]
[Produces("application/json")]
public class CategoriesController(AppDbContext db) : ControllerBase
{
    /// <summary>Gets all categories with their products, or the category with a given URL slug.</summary>
    /// <param name="slug">If given, returns a list with the matching category (0 or 1 items).</param>
    [HttpGet]
    [ProducesResponseType<IEnumerable<CategoryDto>>(StatusCodes.Status200OK)]
    public async Task<ActionResult<IEnumerable<CategoryDto>>> GetCategories([FromQuery] string? slug = null)
    {
        var query = db.Categories.Include(c => c.Products).AsQueryable();
        if (slug is not null)
            query = query.Where(c => c.UrlSlug == slug);

        var categories = await query.OrderBy(c => c.Name).ToListAsync();
        return Ok(categories.Select(c => c.ToDto()));
    }

    /// <summary>Gets a category, with its products, by id.</summary>
    [HttpGet("{id:int}")]
    [ProducesResponseType<CategoryDto>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<CategoryDto>> GetCategory(int id)
    {
        var category = await db.Categories.Include(c => c.Products).FirstOrDefaultAsync(c => c.Id == id);
        return category is null ? NotFound() : Ok(category.ToDto());
    }

    /// <summary>Creates a category. Requires a valid JWT.</summary>
    [HttpPost]
    [Authorize]
    [Consumes("application/json")]
    [ProducesResponseType<CategoryDto>(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<CategoryDto>> CreateCategory(CreateCategoryDto dto)
    {
        var category = new Category
        {
            Name = dto.Name.Trim(),
            Image = dto.Image,
            UrlSlug = await CreateUniqueSlugAsync(dto.Name),
        };

        db.Categories.Add(category);
        await db.SaveChangesAsync();

        return CreatedAtAction(nameof(GetCategory), new { id = category.Id }, category.ToDto());
    }

    /// <summary>Updates a category with a JSON Patch document. Requires a valid JWT.</summary>
    /// <remarks>
    /// Every field except the id can be changed: /name, /image. The URL slug follows the name.
    /// Example body: [{ "op": "replace", "path": "/name", "value": "Tröjor" }]
    /// </remarks>
    [HttpPatch("{id:int}")]
    [Authorize]
    [Consumes("application/json-patch+json", "application/json")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UpdateCategory(int id, JsonPatchDocument<UpdateCategoryDto> patch)
    {
        var category = await db.Categories.FindAsync(id);
        if (category is null)
            return NotFound();

        var dto = category.ToUpdateDto();
        patch.ApplyTo(dto, error => ModelState.AddModelError(error.Operation?.path ?? "patch", error.ErrorMessage));
        if (!ModelState.IsValid || !TryValidateModel(dto))
            return ValidationProblem(ModelState);

        var newName = dto.Name.Trim();
        if (newName != category.Name)
        {
            category.Name = newName;
            category.UrlSlug = await CreateUniqueSlugAsync(newName, category.Id);
        }
        category.Image = dto.Image;

        await db.SaveChangesAsync();
        return NoContent();
    }

    /// <summary>Deletes a category. Its products are kept. Requires a valid JWT.</summary>
    [HttpDelete("{id:int}")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeleteCategory(int id)
    {
        var category = await db.Categories.FindAsync(id);
        if (category is null)
            return NotFound();

        db.Categories.Remove(category);
        await db.SaveChangesAsync();
        return NoContent();
    }

    /// <summary>Adds an existing product to a category. Requires a valid JWT.</summary>
    [HttpPost("{categoryId:int}/products/{productId:int}")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> AddProductToCategory(int categoryId, int productId)
    {
        var category = await db.Categories.Include(c => c.Products).FirstOrDefaultAsync(c => c.Id == categoryId);
        var product = await db.Products.FindAsync(productId);
        if (category is null || product is null)
            return NotFound();

        if (category.Products.All(p => p.Id != productId))
        {
            category.Products.Add(product);
            await db.SaveChangesAsync();
        }
        return NoContent();
    }

    /// <summary>Removes a product from a category (the product itself is not deleted). Requires a valid JWT.</summary>
    [HttpDelete("{categoryId:int}/products/{productId:int}")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> RemoveProductFromCategory(int categoryId, int productId)
    {
        var category = await db.Categories.Include(c => c.Products).FirstOrDefaultAsync(c => c.Id == categoryId);
        var product = category?.Products.FirstOrDefault(p => p.Id == productId);
        if (category is null || product is null)
            return NotFound();

        category.Products.Remove(product);
        await db.SaveChangesAsync();
        return NoContent();
    }

    private Task<string> CreateUniqueSlugAsync(string name, int? excludeId = null) =>
        SlugGenerator.CreateUniqueAsync(name, slug =>
            db.Categories.AnyAsync(c => c.UrlSlug == slug && c.Id != excludeId));
}
