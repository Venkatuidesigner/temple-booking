using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.EntityFrameworkCore;
using TempleBooking.Api.Data;
using TempleBooking.Api.Models;
using TempleBooking.Api.Services;

namespace TempleBooking.Api.Security;

/// <summary>
/// Lets a person in when their role has one of the areas. Without areas, any staff member may use the API.
/// The user and role are read from the database each time, so switching someone off works at once.
/// </summary>
[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method)]
public class StaffOnlyAttribute(params Area[] areas) : Attribute, IAsyncAuthorizationFilter
{
    public Area[] Areas { get; } = areas;

    public async Task OnAuthorizationAsync(AuthorizationFilterContext context)
    {
        var request = context.HttpContext;
        var id = request.User.FindFirst(TokenMaker.UserClaim)?.Value;
        var version = request.User.FindFirst(TokenMaker.VersionClaim)?.Value;
        if (id is null) throw new RuleException("signed_out");

        var db = request.RequestServices.GetRequiredService<TempleDb>();
        var user = await db.Users.AsNoTracking().Include(x => x.Role!.Areas).FirstOrDefaultAsync(x => x.Id == id);
        if (user is not { IsActive: true } || user.TokenVersion.ToString() != version)
            throw new RuleException("signed_out");
        if (Areas.Length > 0 && !user.Role!.Areas.Any(x => x.IsActive && Areas.Contains(x.Area)))
            throw new RuleException("not_allowed");
        request.RequestServices.GetRequiredService<CurrentStaff>().User = user;
    }
}
