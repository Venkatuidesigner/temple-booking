using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using TempleBooking.Api.Security;
using TempleBooking.Api.Services;

namespace TempleBooking.Api.Data;

/// <summary>Used only by "dotnet ef", so migrations are always written for SQL Server.</summary>
public class DesignTimeDb : IDesignTimeDbContextFactory<TempleDb>
{
    public TempleDb CreateDbContext(string[] args) =>
        new(
            new DbContextOptionsBuilder<TempleDb>().UseSqlServer("Server=.").Options,
            new IndiaClock(new ConfigurationBuilder().Build()),
            new CurrentStaff());
}
