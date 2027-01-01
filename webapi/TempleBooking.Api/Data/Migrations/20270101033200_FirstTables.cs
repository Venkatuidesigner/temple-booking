using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TempleBooking.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class FirstTables : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "announcements",
                columns: table => new
                {
                    id = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: false),
                    notice_date = table.Column<DateOnly>(type: "date", nullable: false),
                    is_urgent = table.Column<bool>(type: "bit", nullable: false),
                    text_en = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    text_ta = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    created_date = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false),
                    created_by = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: false),
                    modified_date = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: true),
                    modified_by = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: true),
                    is_active = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_announcements", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "audit_log",
                columns: table => new
                {
                    id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    who = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false),
                    action = table.Column<string>(type: "nvarchar(60)", maxLength: 60, nullable: false),
                    target = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    before_value = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    after_value = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    created_date = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false),
                    created_by = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: false),
                    modified_date = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: true),
                    modified_by = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: true),
                    is_active = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_audit_log", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "one_time_codes",
                columns: table => new
                {
                    id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    mobile = table.Column<string>(type: "char(10)", unicode: false, fixedLength: true, maxLength: 10, nullable: false),
                    code_hash = table.Column<string>(type: "varchar(200)", unicode: false, maxLength: 200, nullable: false),
                    sent_at = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false),
                    expires_at = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false),
                    tries = table.Column<int>(type: "int", nullable: false),
                    used_at = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: true),
                    created_date = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false),
                    created_by = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: false),
                    modified_date = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: true),
                    modified_by = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: true),
                    is_active = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_one_time_codes", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "pictures",
                columns: table => new
                {
                    id = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: false),
                    file_url = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: false),
                    credit = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false),
                    in_gallery = table.Column<bool>(type: "bit", nullable: false),
                    name_en = table.Column<string>(type: "nvarchar(60)", maxLength: 60, nullable: false),
                    name_ta = table.Column<string>(type: "nvarchar(60)", maxLength: 60, nullable: false),
                    created_date = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false),
                    created_by = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: false),
                    modified_date = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: true),
                    modified_by = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: true),
                    is_active = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_pictures", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "roles",
                columns: table => new
                {
                    id = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: false),
                    name_ta = table.Column<string>(type: "nvarchar(60)", maxLength: 60, nullable: false),
                    name_en = table.Column<string>(type: "nvarchar(60)", maxLength: 60, nullable: false),
                    built_in = table.Column<bool>(type: "bit", nullable: false),
                    created_date = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false),
                    created_by = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: false),
                    modified_date = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: true),
                    modified_by = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: true),
                    is_active = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_roles", x => x.id);
                });

            migrationBuilder.CreateTable(
                name: "services",
                columns: table => new
                {
                    id = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: false),
                    contribution = table.Column<decimal>(type: "decimal(10,2)", precision: 10, scale: 2, nullable: false),
                    capacity = table.Column<int>(type: "int", nullable: false),
                    description_en = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: false),
                    description_ta = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: false),
                    name_en = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                    name_ta = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                    created_date = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false),
                    created_by = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: false),
                    modified_date = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: true),
                    modified_by = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: true),
                    is_active = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_services", x => x.id);
                    table.CheckConstraint("ck_services_numbers", "contribution >= 0 AND capacity >= 1");
                });

            migrationBuilder.CreateTable(
                name: "settings",
                columns: table => new
                {
                    id = table.Column<int>(type: "int", nullable: false),
                    max_people = table.Column<int>(type: "int", nullable: false),
                    cancel_hours = table.Column<int>(type: "int", nullable: false),
                    services_enabled = table.Column<bool>(type: "bit", nullable: false),
                    retention_days = table.Column<int>(type: "int", nullable: false),
                    created_date = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false),
                    created_by = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: false),
                    modified_date = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: true),
                    modified_by = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: true),
                    is_active = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_settings", x => x.id);
                    table.CheckConstraint("ck_settings_numbers", "max_people >= 1 AND cancel_hours >= 0 AND retention_days >= 1");
                    table.CheckConstraint("ck_settings_one_row", "id = 1");
                });

            migrationBuilder.CreateTable(
                name: "temple",
                columns: table => new
                {
                    id = table.Column<int>(type: "int", nullable: false),
                    phone = table.Column<string>(type: "varchar(20)", unicode: false, maxLength: 20, nullable: false),
                    map_url = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    address_en = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: false),
                    address_ta = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: false),
                    deity_en = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: false),
                    deity_ta = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: false),
                    history_en = table.Column<string>(type: "nvarchar(4000)", maxLength: 4000, nullable: false),
                    history_ta = table.Column<string>(type: "nvarchar(4000)", maxLength: 4000, nullable: false),
                    name_en = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                    name_ta = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                    place_en = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                    place_ta = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                    created_date = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false),
                    created_by = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: false),
                    modified_date = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: true),
                    modified_by = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: true),
                    is_active = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_temple", x => x.id);
                    table.CheckConstraint("ck_temple_one_row", "id = 1");
                });

            migrationBuilder.CreateTable(
                name: "festivals",
                columns: table => new
                {
                    id = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: false),
                    picture_id = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: true),
                    status = table.Column<string>(type: "varchar(20)", nullable: false),
                    needs_approval = table.Column<bool>(type: "bit", nullable: false),
                    description_en = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: false),
                    description_ta = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: false),
                    instructions_en = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: false),
                    instructions_ta = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: false),
                    name_en = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                    name_ta = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                    created_date = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false),
                    created_by = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: false),
                    modified_date = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: true),
                    modified_by = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: true),
                    is_active = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_festivals", x => x.id);
                    table.CheckConstraint("ck_festivals_status", "status IN ('draft', 'published')");
                    table.ForeignKey(
                        name: "FK_festivals_pictures_picture_id",
                        column: x => x.picture_id,
                        principalTable: "pictures",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "role_areas",
                columns: table => new
                {
                    role_id = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: false),
                    area = table.Column<string>(type: "varchar(20)", nullable: false),
                    created_date = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false),
                    created_by = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: false),
                    modified_date = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: true),
                    modified_by = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: true),
                    is_active = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_role_areas", x => new { x.role_id, x.area });
                    table.CheckConstraint("ck_role_areas_area", "area IN ('dashboard', 'festivals', 'pictures', 'slots', 'bookings', 'reports', 'services', 'notices', 'settings', 'users', 'roles', 'gate')");
                    table.ForeignKey(
                        name: "FK_role_areas_roles_role_id",
                        column: x => x.role_id,
                        principalTable: "roles",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "users",
                columns: table => new
                {
                    id = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: false),
                    name = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false),
                    username = table.Column<string>(type: "varchar(30)", unicode: false, maxLength: 30, nullable: false),
                    password_hash = table.Column<string>(type: "varchar(200)", unicode: false, maxLength: 200, nullable: false),
                    token_version = table.Column<int>(type: "int", nullable: false),
                    role_id = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: false),
                    photo_url = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: true),
                    created_date = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false),
                    created_by = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: false),
                    modified_date = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: true),
                    modified_by = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: true),
                    is_active = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_users", x => x.id);
                    table.ForeignKey(
                        name: "FK_users_roles_role_id",
                        column: x => x.role_id,
                        principalTable: "roles",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "service_dates",
                columns: table => new
                {
                    service_id = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: false),
                    service_date = table.Column<DateOnly>(type: "date", nullable: false),
                    created_date = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false),
                    created_by = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: false),
                    modified_date = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: true),
                    modified_by = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: true),
                    is_active = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_service_dates", x => new { x.service_id, x.service_date });
                    table.ForeignKey(
                        name: "FK_service_dates_services_service_id",
                        column: x => x.service_id,
                        principalTable: "services",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "temple_hours",
                columns: table => new
                {
                    id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    temple_id = table.Column<int>(type: "int", nullable: false),
                    from_time = table.Column<TimeOnly>(type: "time(0)", precision: 0, nullable: false),
                    to_time = table.Column<TimeOnly>(type: "time(0)", precision: 0, nullable: false),
                    label_en = table.Column<string>(type: "nvarchar(60)", maxLength: 60, nullable: false),
                    label_ta = table.Column<string>(type: "nvarchar(60)", maxLength: 60, nullable: false),
                    created_date = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false),
                    created_by = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: false),
                    modified_date = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: true),
                    modified_by = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: true),
                    is_active = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_temple_hours", x => x.id);
                    table.CheckConstraint("ck_temple_hours_order", "to_time > from_time");
                    table.ForeignKey(
                        name: "FK_temple_hours_temple_temple_id",
                        column: x => x.temple_id,
                        principalTable: "temple",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "festival_activities",
                columns: table => new
                {
                    festival_id = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: false),
                    position = table.Column<int>(type: "int", nullable: false),
                    text_en = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    text_ta = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    created_date = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false),
                    created_by = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: false),
                    modified_date = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: true),
                    modified_by = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: true),
                    is_active = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_festival_activities", x => new { x.festival_id, x.position });
                    table.ForeignKey(
                        name: "FK_festival_activities_festivals_festival_id",
                        column: x => x.festival_id,
                        principalTable: "festivals",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "festival_dates",
                columns: table => new
                {
                    festival_id = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: false),
                    visit_date = table.Column<DateOnly>(type: "date", nullable: false),
                    is_open = table.Column<bool>(type: "bit", nullable: false),
                    closes_at = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false),
                    created_date = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false),
                    created_by = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: false),
                    modified_date = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: true),
                    modified_by = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: true),
                    is_active = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_festival_dates", x => new { x.festival_id, x.visit_date });
                    table.ForeignKey(
                        name: "FK_festival_dates_festivals_festival_id",
                        column: x => x.festival_id,
                        principalTable: "festivals",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "service_bookings",
                columns: table => new
                {
                    @ref = table.Column<string>(name: "ref", type: "varchar(12)", unicode: false, maxLength: 12, nullable: false),
                    request_key = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: false),
                    service_id = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: false),
                    service_date = table.Column<DateOnly>(type: "date", nullable: false),
                    name = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: true),
                    mobile = table.Column<string>(type: "char(10)", unicode: false, fixedLength: true, maxLength: 10, nullable: true),
                    status = table.Column<string>(type: "varchar(20)", nullable: false),
                    created_date = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false),
                    created_by = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: false),
                    modified_date = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: true),
                    modified_by = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: true),
                    is_active = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_service_bookings", x => x.@ref);
                    table.CheckConstraint("ck_service_bookings_status", "status IN ('confirmed', 'cancelled')");
                    table.ForeignKey(
                        name: "FK_service_bookings_service_dates_service_id_service_date",
                        columns: x => new { x.service_id, x.service_date },
                        principalTable: "service_dates",
                        principalColumns: new[] { "service_id", "service_date" },
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "slots",
                columns: table => new
                {
                    id = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: false),
                    festival_id = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: false),
                    visit_date = table.Column<DateOnly>(type: "date", nullable: false),
                    start_time = table.Column<TimeOnly>(type: "time(0)", precision: 0, nullable: false),
                    end_time = table.Column<TimeOnly>(type: "time(0)", precision: 0, nullable: false),
                    capacity = table.Column<int>(type: "int", nullable: false),
                    walk_in_quota = table.Column<int>(type: "int", nullable: false),
                    walk_ins = table.Column<int>(type: "int", nullable: false),
                    is_open = table.Column<bool>(type: "bit", nullable: false),
                    created_date = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false),
                    created_by = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: false),
                    modified_date = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: true),
                    modified_by = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: true),
                    is_active = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_slots", x => x.id);
                    table.CheckConstraint("ck_slots_capacity", "capacity >= 1");
                    table.CheckConstraint("ck_slots_order", "end_time > start_time");
                    table.CheckConstraint("ck_slots_walk_ins", "walk_ins >= 0 AND walk_ins <= walk_in_quota");
                    table.ForeignKey(
                        name: "FK_slots_festival_dates_festival_id_visit_date",
                        columns: x => new { x.festival_id, x.visit_date },
                        principalTable: "festival_dates",
                        principalColumns: new[] { "festival_id", "visit_date" },
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_slots_festivals_festival_id",
                        column: x => x.festival_id,
                        principalTable: "festivals",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "bookings",
                columns: table => new
                {
                    @ref = table.Column<string>(name: "ref", type: "varchar(12)", unicode: false, maxLength: 12, nullable: false),
                    request_key = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: false),
                    slot_id = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: false),
                    festival_id = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: false),
                    visit_date = table.Column<DateOnly>(type: "date", nullable: false),
                    name = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: true),
                    mobile = table.Column<string>(type: "char(10)", unicode: false, fixedLength: true, maxLength: 10, nullable: true),
                    email = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: true),
                    note = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true),
                    people = table.Column<int>(type: "int", nullable: false),
                    needs_help = table.Column<bool>(type: "bit", nullable: false),
                    status = table.Column<string>(type: "varchar(20)", nullable: false),
                    checked_in_at = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: true),
                    people_came = table.Column<int>(type: "int", nullable: true),
                    cancel_reason = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true),
                    created_date = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false),
                    created_by = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: false),
                    modified_date = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: true),
                    modified_by = table.Column<string>(type: "varchar(40)", unicode: false, maxLength: 40, nullable: true),
                    is_active = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_bookings", x => x.@ref);
                    table.CheckConstraint("ck_bookings_came", "people_came >= 1 AND people_came <= people");
                    table.CheckConstraint("ck_bookings_people", "people >= 1");
                    table.CheckConstraint("ck_bookings_status", "status IN ('pending', 'confirmed', 'checkedin', 'cancelled', 'rejected')");
                    table.ForeignKey(
                        name: "FK_bookings_slots_slot_id",
                        column: x => x.slot_id,
                        principalTable: "slots",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "ix_audit_log_created_date",
                table: "audit_log",
                column: "created_date");

            migrationBuilder.CreateIndex(
                name: "ix_bookings_day",
                table: "bookings",
                columns: new[] { "visit_date", "status" })
                .Annotation("SqlServer:Include", new[] { "festival_id", "slot_id", "people", "people_came" });

            migrationBuilder.CreateIndex(
                name: "ix_bookings_mobile",
                table: "bookings",
                column: "mobile");

            migrationBuilder.CreateIndex(
                name: "ix_bookings_slot",
                table: "bookings",
                columns: new[] { "slot_id", "status" })
                .Annotation("SqlServer:Include", new[] { "people", "people_came" });

            migrationBuilder.CreateIndex(
                name: "ux_bookings_one_active",
                table: "bookings",
                columns: new[] { "festival_id", "visit_date", "mobile" },
                unique: true,
                filter: "status IN ('pending', 'confirmed', 'checkedin') AND mobile IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "ux_bookings_request_key",
                table: "bookings",
                column: "request_key",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_festivals_picture_id",
                table: "festivals",
                column: "picture_id");

            migrationBuilder.CreateIndex(
                name: "ix_one_time_codes_mobile",
                table: "one_time_codes",
                columns: new[] { "mobile", "sent_at" });

            migrationBuilder.CreateIndex(
                name: "ux_roles_name_en",
                table: "roles",
                column: "name_en",
                unique: true,
                filter: "is_active = 1");

            migrationBuilder.CreateIndex(
                name: "ux_roles_name_ta",
                table: "roles",
                column: "name_ta",
                unique: true,
                filter: "is_active = 1");

            migrationBuilder.CreateIndex(
                name: "ix_service_bookings_day",
                table: "service_bookings",
                columns: new[] { "service_id", "service_date", "status" });

            migrationBuilder.CreateIndex(
                name: "ux_service_bookings_one_active",
                table: "service_bookings",
                columns: new[] { "service_id", "service_date", "mobile" },
                unique: true,
                filter: "status = 'confirmed' AND mobile IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "ux_service_bookings_request_key",
                table: "service_bookings",
                column: "request_key",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_slots_festival_id_visit_date",
                table: "slots",
                columns: new[] { "festival_id", "visit_date" });

            migrationBuilder.CreateIndex(
                name: "IX_temple_hours_temple_id",
                table: "temple_hours",
                column: "temple_id");

            migrationBuilder.CreateIndex(
                name: "IX_users_role_id",
                table: "users",
                column: "role_id");

            migrationBuilder.CreateIndex(
                name: "ux_users_username",
                table: "users",
                column: "username",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "announcements");

            migrationBuilder.DropTable(
                name: "audit_log");

            migrationBuilder.DropTable(
                name: "bookings");

            migrationBuilder.DropTable(
                name: "festival_activities");

            migrationBuilder.DropTable(
                name: "one_time_codes");

            migrationBuilder.DropTable(
                name: "role_areas");

            migrationBuilder.DropTable(
                name: "service_bookings");

            migrationBuilder.DropTable(
                name: "settings");

            migrationBuilder.DropTable(
                name: "temple_hours");

            migrationBuilder.DropTable(
                name: "users");

            migrationBuilder.DropTable(
                name: "slots");

            migrationBuilder.DropTable(
                name: "service_dates");

            migrationBuilder.DropTable(
                name: "temple");

            migrationBuilder.DropTable(
                name: "roles");

            migrationBuilder.DropTable(
                name: "festival_dates");

            migrationBuilder.DropTable(
                name: "services");

            migrationBuilder.DropTable(
                name: "festivals");

            migrationBuilder.DropTable(
                name: "pictures");
        }
    }
}
