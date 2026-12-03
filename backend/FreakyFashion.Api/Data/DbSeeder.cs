using FreakyFashion.Api.Entities;
using FreakyFashion.Api.Services;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace FreakyFashion.Api.Data;

/// <summary>Fills an empty database with an admin user and some example products.</summary>
public static class DbSeeder
{
    public static async Task SeedAsync(AppDbContext db, IConfiguration config)
    {
        await SeedAdminAsync(db, config);
        await SeedCatalogAsync(db);
    }

    private static async Task SeedAdminAsync(AppDbContext db, IConfiguration config)
    {
        var username = config["AdminUser:Username"];
        var password = config["AdminUser:Password"];
        if (string.IsNullOrWhiteSpace(username) || string.IsNullOrWhiteSpace(password))
            return;
        if (await db.Users.AnyAsync(u => u.Username == username))
            return;

        var user = new User { Username = username };
        // Only a salted hash of the password is stored, never the password itself.
        user.PasswordHash = new PasswordHasher<User>().HashPassword(user, password);
        db.Users.Add(user);
        await db.SaveChangesAsync();
    }

    private static async Task SeedCatalogAsync(AppDbContext db)
    {
        if (await db.Products.AnyAsync() || await db.Categories.AnyAsync())
            return;

        Category NewCategory(string name, string image) =>
            new() { Name = name, Image = image, UrlSlug = SlugGenerator.Slugify(name) };

        var tshirts = NewCategory("T-shirts", "/images/vit-t-shirt.svg");
        var hoodies = NewCategory("Hoodies", "/images/svart-hoodie.svg");
        var pants = NewCategory("Byxor", "/images/bla-jeans.svg");
        var accessories = NewCategory("Accessoarer", "/images/svart-keps.svg");
        var news = NewCategory("Nyheter", "/images/rosa-t-shirt.svg");

        Product NewProduct(string name, string description, decimal price, string image, params Category[] categories) =>
            new()
            {
                Name = name,
                Description = description,
                Price = price,
                Image = image,
                UrlSlug = SlugGenerator.Slugify(name),
                Categories = categories.ToList(),
            };

        db.Products.AddRange(
            NewProduct("Svart T-shirt", "En klassisk svart t-shirt i ekologisk bomull.", 199, "/images/svart-t-shirt.svg", tshirts),
            NewProduct("Vit T-shirt", "Ren vit t-shirt med rak passform.", 199, "/images/vit-t-shirt.svg", tshirts),
            NewProduct("Rosa T-shirt", "Freaky rosa t-shirt för den modige.", 249, "/images/rosa-t-shirt.svg", tshirts, news),
            NewProduct("Grön T-shirt", "Skogsgrön t-shirt i mjuk bomull.", 229, "/images/gron-t-shirt.svg", tshirts),
            NewProduct("Svart Hoodie", "Varm hoodie med känguruficka.", 499, "/images/svart-hoodie.svg", hoodies),
            NewProduct("Grå Hoodie", "Mjuk grå hoodie med dragsko.", 449, "/images/gra-hoodie.svg", hoodies),
            NewProduct("Lila Hoodie", "Lila hoodie i oversize-modell.", 549, "/images/lila-hoodie.svg", hoodies, news),
            NewProduct("Blå Jeans", "Raka jeans i klassisk blå tvätt.", 699, "/images/bla-jeans.svg", pants),
            NewProduct("Svarta Jeans", "Smala svarta jeans med stretch.", 749, "/images/svarta-jeans.svg", pants),
            NewProduct("Beige Chinos", "Lätta chinos för vår och sommar.", 599, "/images/beige-chinos.svg", pants, news),
            NewProduct("Svart Keps", "Keps med justerbart band.", 179, "/images/svart-keps.svg", accessories),
            NewProduct("Röd Mössa", "Stickad mössa i ull.", 199, "/images/rod-mossa.svg", accessories, news));

        await db.SaveChangesAsync();
    }
}
