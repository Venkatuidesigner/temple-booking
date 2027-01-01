using TempleBooking.Api.Models;

namespace TempleBooking.Api.Data;

// One class for each table. TempleDb turns the names into snake_case.

/// <summary>The columns every table has. TempleDb fills the dates and names when it saves.</summary>
public abstract class TrackedRow
{
    public DateTime CreatedDate { get; set; }
    /// <summary>The id of a user, or "devotee" or "system".</summary>
    public string CreatedBy { get; set; } = "";
    /// <summary>Empty until the first change.</summary>
    public DateTime? ModifiedDate { get; set; }
    public string? ModifiedBy { get; set; }
    /// <summary>Rows are switched off and not deleted, so old bookings still find what they point to.</summary>
    public bool IsActive { get; set; } = true;
}

public class TempleRow : TrackedRow
{
    public int Id { get; set; } = 1;
    public Bi Name { get; set; } = new("", "");
    public Bi Place { get; set; } = new("", "");
    public Bi Deity { get; set; } = new("", "");
    public Bi History { get; set; } = new("", "");
    public Bi Address { get; set; } = new("", "");
    public string Phone { get; set; } = "";
    public string MapUrl { get; set; } = "";
    public List<TempleHoursRow> Hours { get; set; } = [];
}

public class TempleHoursRow : TrackedRow
{
    public int Id { get; set; }
    public int TempleId { get; set; } = 1;
    public Bi Label { get; set; } = new("", "");
    public TimeOnly FromTime { get; set; }
    public TimeOnly ToTime { get; set; }
}

public class SettingsRow : TrackedRow
{
    public int Id { get; set; } = 1;
    public int MaxPeople { get; set; } = 6;
    public int CancelHours { get; set; } = 12;
    public bool ServicesEnabled { get; set; }
    public int RetentionDays { get; set; } = 90;
}

public class RoleRow : TrackedRow
{
    public string Id { get; set; } = "";
    public string NameTa { get; set; } = "";
    public string NameEn { get; set; } = "";
    public bool BuiltIn { get; set; }
    public List<RoleAreaRow> Areas { get; set; } = [];
}

public class RoleAreaRow : TrackedRow
{
    public string RoleId { get; set; } = "";
    public Area Area { get; set; }
}

public class UserRow : TrackedRow
{
    public string Id { get; set; } = "";
    public string Name { get; set; } = "";
    public string Username { get; set; } = "";
    public string PasswordHash { get; set; } = "";
    /// <summary>Goes up when the password changes, so older tokens stop working.</summary>
    public int TokenVersion { get; set; }
    public string RoleId { get; set; } = "";
    public RoleRow? Role { get; set; }
    public string? PhotoUrl { get; set; }
}

public class PictureRow : TrackedRow
{
    public string Id { get; set; } = "";
    public Bi Name { get; set; } = new("", "");
    public string FileUrl { get; set; } = "";
    public string Credit { get; set; } = "";
    public bool InGallery { get; set; }
}

public class FestivalRow : TrackedRow
{
    public string Id { get; set; } = "";
    public string? PictureId { get; set; }
    public FestivalStatus Status { get; set; }
    public bool NeedsApproval { get; set; }
    public Bi Name { get; set; } = new("", "");
    public Bi Description { get; set; } = new("", "");
    public Bi Instructions { get; set; } = new("", "");
    public List<FestivalActivityRow> Activities { get; set; } = [];
    public List<FestivalDateRow> Dates { get; set; } = [];
}

public class FestivalActivityRow : TrackedRow
{
    public string FestivalId { get; set; } = "";
    public int Position { get; set; }
    public Bi Text { get; set; } = new("", "");
}

public class FestivalDateRow : TrackedRow
{
    public string FestivalId { get; set; } = "";
    public DateOnly VisitDate { get; set; }
    public bool IsOpen { get; set; }
    public DateTime ClosesAt { get; set; }
}

public class SlotRow : TrackedRow
{
    public string Id { get; set; } = "";
    public string FestivalId { get; set; } = "";
    public FestivalRow? Festival { get; set; }
    public DateOnly VisitDate { get; set; }
    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }
    public int Capacity { get; set; }
    public int WalkInQuota { get; set; }
    public int WalkIns { get; set; }
    public bool IsOpen { get; set; } = true;

    public DateTime StartsAt => VisitDate.ToDateTime(StartTime);
    public DateTime EndsAt => VisitDate.ToDateTime(EndTime);
}

public class BookingRow : TrackedRow
{
    public string Ref { get; set; } = "";
    public string RequestKey { get; set; } = "";
    public string SlotId { get; set; } = "";
    public SlotRow? Slot { get; set; }
    /// <summary>Same as the slot. Kept here for the rule of one booking a day.</summary>
    public string FestivalId { get; set; } = "";
    public DateOnly VisitDate { get; set; }
    // The personal details are emptied after the retention days.
    public string? Name { get; set; }
    public string? Mobile { get; set; }
    public string? Email { get; set; }
    public string? Note { get; set; }
    public int People { get; set; }
    public bool NeedsHelp { get; set; }
    public BookingStatus Status { get; set; }
    public DateTime? CheckedInAt { get; set; }
    public int? PeopleCame { get; set; }
    public string? CancelReason { get; set; }
}

public class ServiceRow : TrackedRow
{
    public string Id { get; set; } = "";
    public Bi Name { get; set; } = new("", "");
    public Bi Description { get; set; } = new("", "");
    public decimal Contribution { get; set; }
    public int Capacity { get; set; }
    public List<ServiceDateRow> Dates { get; set; } = [];
}

public class ServiceDateRow : TrackedRow
{
    public string ServiceId { get; set; } = "";
    public DateOnly ServiceDate { get; set; }
}

public class ServiceBookingRow : TrackedRow
{
    public string Ref { get; set; } = "";
    public string RequestKey { get; set; } = "";
    public string ServiceId { get; set; } = "";
    public DateOnly ServiceDate { get; set; }
    public string? Name { get; set; }
    public string? Mobile { get; set; }
    public ServiceBookingStatus Status { get; set; }
}

public class AnnouncementRow : TrackedRow
{
    public string Id { get; set; } = "";
    public DateOnly NoticeDate { get; set; }
    public bool IsUrgent { get; set; }
    public Bi Text { get; set; } = new("", "");
}

public class AuditRow : TrackedRow
{
    public long Id { get; set; }
    /// <summary>The name at that time. created_by has the id.</summary>
    public string Who { get; set; } = "";
    public string Action { get; set; } = "";
    public string Target { get; set; } = "";
    public string BeforeValue { get; set; } = "";
    public string AfterValue { get; set; } = "";
}

/// <summary>A code sent by SMS. sent_at, expires_at and used_at are UTC.</summary>
public class OneTimeCodeRow : TrackedRow
{
    public long Id { get; set; }
    public string Mobile { get; set; } = "";
    public string CodeHash { get; set; } = "";
    public DateTime SentAt { get; set; }
    public DateTime ExpiresAt { get; set; }
    public int Tries { get; set; }
    public DateTime? UsedAt { get; set; }
}
