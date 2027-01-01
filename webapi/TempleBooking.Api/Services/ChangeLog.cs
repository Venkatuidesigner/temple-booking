using TempleBooking.Api.Data;
using TempleBooking.Api.Security;

namespace TempleBooking.Api.Services;

/// <summary>Writes who changed what. The line is saved together with the change.</summary>
public class ChangeLog(TempleDb db, CurrentStaff staff)
{
    public void Write(string action, string target, object? before, object? after) =>
        db.AuditLog.Add(new AuditRow
        {
            Who = staff.User?.Name ?? "Devotee",
            Action = action,
            Target = target,
            BeforeValue = before?.ToString() ?? "",
            AfterValue = after?.ToString() ?? "",
        });
}
