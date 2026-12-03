namespace FreakyFashion.Api.Entities;

/// <summary>An administrator who may create, update and delete products and categories.</summary>
public class User
{
    public int Id { get; set; }
    public required string Username { get; set; }
    public string PasswordHash { get; set; } = string.Empty;
}
