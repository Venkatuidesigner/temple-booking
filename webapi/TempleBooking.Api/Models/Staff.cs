namespace TempleBooking.Api.Models;

public record SignInInput(string Username, string Password);

public record SignedInUser(User User, Role Role);

/// <param name="Token">Send it as "Authorization: Bearer" with every staff call.</param>
public record SignInResult(string Token, DateTimeOffset ExpiresAt, User User, Role Role);

public record ChangePasswordInput(string Current, string Next);

public record Role(string Id, Bi Name, List<Area> Areas);

public record RoleInput(Bi Name, List<Area> Areas);

/// <param name="Role">The id of a role: super, admin, staff or a custom one.</param>
public record User(string Id, string Name, string Username, string Role, bool Active, string? Photo = null);

/// <param name="Role">The id of a role: super, admin, staff or a custom one.</param>
/// <param name="Password">Needed for a new user. Left out, the present password stays.</param>
public record UserInput(
    string Name,
    string Username,
    string Role,
    bool Active,
    string? Photo = null,
    string? Password = null);
