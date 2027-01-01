using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using TempleBooking.Api.Data;
using TempleBooking.Api.Models;
using TempleBooking.Api.Security;

namespace TempleBooking.Api.Services;

/// <summary>Every rule about staff users, their passwords and their roles.</summary>
public class StaffService(TempleDb db, ChangeLog log, CurrentStaff staff, IPasswordHasher<UserRow> hasher)
{
    public const string SuperRole = "super";

    public async Task<UserRow> SignIn(SignInInput input)
    {
        var username = input.Username.Trim().ToLowerInvariant();
        var user = await db.Users.Include(x => x.Role!.Areas).FirstOrDefaultAsync(x => x.Username == username);
        if (user is null)
        {
            // Takes as long as a real check, so the time does not show which usernames exist.
            hasher.HashPassword(new UserRow(), input.Password);
            throw new RuleException("sign_in");
        }
        if (!PasswordIsRight(user, input.Password)) throw new RuleException("sign_in");
        if (!user.IsActive) throw new RuleException("switched_off");
        return user;
    }

    public Task ChangeMyPassword(ChangePasswordInput input) => db.InOneStep(async () =>
    {
        var me = await db.Users.FirstAsync(x => x.Id == staff.User!.Id);
        if (!PasswordIsRight(me, input.Current)) throw new RuleException("password_wrong");
        SetPassword(me, input.Next);
        log.Write("Password changed", me.Name, "", "");
        return true;
    });

    public async Task<List<User>> Users()
    {
        var users = await db.Users.AsNoTracking().OrderBy(x => x.Name).ToListAsync();
        return users.Select(x => x.ToModel()).ToList();
    }

    public Task<User> AddUser(UserInput input) => db.InOneStep(async () =>
    {
        var user = new UserRow { Id = NewId.For("u") };
        CheckMayManage(await FindRole(input.Role));
        if (input.Role == SuperRole) throw new RuleException("not_allowed");
        await Fill(user, input);
        SetPassword(user, input.Password);
        db.Users.Add(user);
        log.Write("User added", user.Name, "", Describe(user));
        return user.ToModel();
    }, whenDuplicate: "username_taken");

    public Task<User> ChangeUser(string id, UserInput input) => db.InOneStep(async () =>
    {
        var user = await db.Users.Include(x => x.Role!.Areas).FirstOrDefaultAsync(x => x.Id == id)
            ?? throw new RuleException("not_found");
        var roleChanges = input.Role != user.RoleId;
        if (id == staff.User!.Id)
        {
            // Nobody can switch off their own account or change their own role.
            if (roleChanges || input.Active != user.IsActive) throw new RuleException("not_allowed");
        }
        else
        {
            CheckMayManage(user.Role!);
            CheckMayManage(await FindRole(input.Role));
        }
        if (roleChanges && input.Role == SuperRole) throw new RuleException("not_allowed");

        var before = Describe(user);
        await Fill(user, input);
        if (!string.IsNullOrEmpty(input.Password)) SetPassword(user, input.Password);
        log.Write("User changed", user.Name, before, Describe(user));
        return user.ToModel();
    }, whenDuplicate: "username_taken");

    private async Task Fill(UserRow user, UserInput input)
    {
        var username = input.Username.Trim().ToLowerInvariant();
        if (input.Name.Trim().Length < 2) throw new RuleException("bad_name");
        Check.Username(username);
        if (await db.Users.AnyAsync(x => x.Id != user.Id && x.Username == username))
            throw new RuleException("username_taken");
        user.Name = input.Name.Trim();
        user.Username = username;
        user.RoleId = input.Role;
        user.IsActive = input.Active;
        user.PhotoUrl = string.IsNullOrWhiteSpace(input.Photo) ? null : input.Photo;
    }

    /// <summary>
    /// The super administrator manages everyone. Others manage only roles that open less than their own,
    /// so nobody can hand out access they do not have.
    /// </summary>
    private void CheckMayManage(RoleRow role)
    {
        var myRole = staff.User!.Role!;
        if (myRole.Id == SuperRole) return;
        var myAreas = AreasOf(myRole);
        var itsAreas = AreasOf(role);
        var opensLess = itsAreas.Count < myAreas.Count;
        var opensSomethingElse = itsAreas.Except(myAreas).Any();
        if (!opensLess || opensSomethingElse) throw new RuleException("not_allowed");
    }

    public async Task<List<Role>> CustomRoles()
    {
        var roles = await db.Roles.AsNoTracking()
            .Include(x => x.Areas)
            .Where(x => !x.BuiltIn && x.IsActive)
            .ToListAsync();
        return roles.Select(x => x.ToModel()).ToList();
    }

    public Task<Role> AddRole(RoleInput input) => db.InOneStep(async () =>
    {
        var role = new RoleRow { Id = NewId.For("r") };
        await Fill(role, input);
        db.Roles.Add(role);
        log.Write("Role added", role.NameEn, "", AreaNames(role));
        return role.ToModel();
    }, whenDuplicate: "role_name");

    public Task<Role> ChangeRole(string id, RoleInput input) => db.InOneStep(async () =>
    {
        var role = await FindCustomRole(id);
        var before = AreaNames(role);
        await Fill(role, input);
        log.Write("Role changed", role.NameEn, before, AreaNames(role));
        return role.ToModel();
    }, whenDuplicate: "role_name");

    public Task RemoveRole(string id) => db.InOneStep(async () =>
    {
        var role = await FindCustomRole(id);
        if (await db.Users.AnyAsync(x => x.RoleId == id)) throw new RuleException("role_used");
        role.IsActive = false;
        log.Write("Role removed", role.NameEn, role.NameEn, "");
        return true;
    });

    private async Task Fill(RoleRow role, RoleInput input)
    {
        Check.Filled(input.Name);
        // Managing roles stays with the super administrator.
        var areas = input.Areas.Distinct().Where(x => x != Area.Roles).ToList();
        if (areas.Count == 0) throw new RuleException("role_areas");
        var name = new Bi(input.Name.Ta.Trim(), input.Name.En.Trim());
        var others = await db.Roles.AsNoTracking().Where(x => x.Id != role.Id && x.IsActive).ToListAsync();
        if (others.Any(x => Same(x.NameEn, name.En) || Same(x.NameTa, name.Ta)))
            throw new RuleException("role_name");
        role.NameTa = name.Ta;
        role.NameEn = name.En;
        foreach (var row in role.Areas) row.IsActive = areas.Contains(row.Area);
        foreach (var area in areas.Where(area => role.Areas.All(x => x.Area != area)).ToList())
            role.Areas.Add(new RoleAreaRow { RoleId = role.Id, Area = area });
    }

    private static bool Same(string a, string b) => a.Equals(b, StringComparison.OrdinalIgnoreCase);

    private async Task<RoleRow> FindRole(string id) =>
        await db.Roles.Include(x => x.Areas).FirstOrDefaultAsync(x => x.Id == id && x.IsActive)
            ?? throw new RuleException("required");

    private async Task<RoleRow> FindCustomRole(string id) =>
        await db.Roles.Include(x => x.Areas).FirstOrDefaultAsync(x => x.Id == id && !x.BuiltIn && x.IsActive)
            ?? throw new RuleException("not_found");

    private bool PasswordIsRight(UserRow user, string password) =>
        hasher.VerifyHashedPassword(user, user.PasswordHash, password) != PasswordVerificationResult.Failed;

    private void SetPassword(UserRow user, string? password)
    {
        Check.Password(password);
        user.PasswordHash = hasher.HashPassword(user, password!);
        user.TokenVersion++;
    }

    private static string Describe(UserRow user) => $"{user.RoleId}, {(user.IsActive ? "active" : "off")}";

    private static List<Area> AreasOf(RoleRow role) =>
        role.Areas.Where(x => x.IsActive).Select(x => x.Area).Order().ToList();

    private static string AreaNames(RoleRow role) => string.Join(", ", AreasOf(role));
}
