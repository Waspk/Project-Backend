using FreakyFashion.Api.Entities;
using Microsoft.EntityFrameworkCore;

namespace FreakyFashion.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Product> Products => Set<Product>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Cart> Carts => Set<Cart>();
    public DbSet<CartItem> CartItems => Set<CartItem>();
    public DbSet<User> Users => Set<User>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Product>(product =>
        {
            product.Property(p => p.Name).HasMaxLength(100);
            product.Property(p => p.Description).HasMaxLength(2000);
            product.Property(p => p.Price).HasPrecision(10, 2);
            product.Property(p => p.Image).HasMaxLength(500);
            product.Property(p => p.UrlSlug).HasMaxLength(120);
            product.HasIndex(p => p.UrlSlug).IsUnique();

            // Many-to-many: a product can be in several categories and vice versa.
            // EF Core creates the join table "ProductCategory" for us.
            product.HasMany(p => p.Categories)
                   .WithMany(c => c.Products)
                   .UsingEntity(join => join.ToTable("ProductCategory"));
        });

        modelBuilder.Entity<Category>(category =>
        {
            category.Property(c => c.Name).HasMaxLength(100);
            category.Property(c => c.Image).HasMaxLength(500);
            category.Property(c => c.UrlSlug).HasMaxLength(120);
            category.HasIndex(c => c.UrlSlug).IsUnique();
        });

        modelBuilder.Entity<CartItem>(item =>
        {
            // One row per product in a cart; adding the same product again increases Quantity.
            item.HasIndex(i => new { i.CartId, i.ProductId }).IsUnique();
            item.HasOne(i => i.Cart).WithMany(c => c.Items).OnDelete(DeleteBehavior.Cascade);
            // Deleting a product also removes it from every cart.
            item.HasOne(i => i.Product).WithMany().OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<User>(user =>
        {
            user.Property(u => u.Username).HasMaxLength(50);
            user.HasIndex(u => u.Username).IsUnique();
        });
    }
}
