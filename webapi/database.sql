IF OBJECT_ID(N'[__EFMigrationsHistory]') IS NULL
BEGIN
    CREATE TABLE [__EFMigrationsHistory] (
        [MigrationId] nvarchar(150) NOT NULL,
        [ProductVersion] nvarchar(32) NOT NULL,
        CONSTRAINT [PK___EFMigrationsHistory] PRIMARY KEY ([MigrationId])
    );
END;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20270101033200_FirstTables'
)
BEGIN
    CREATE TABLE [announcements] (
        [id] varchar(40) NOT NULL,
        [notice_date] date NOT NULL,
        [is_urgent] bit NOT NULL,
        [text_en] nvarchar(500) NOT NULL,
        [text_ta] nvarchar(500) NOT NULL,
        [created_date] datetime2(0) NOT NULL,
        [created_by] varchar(40) NOT NULL,
        [modified_date] datetime2(0) NULL,
        [modified_by] varchar(40) NULL,
        [is_active] bit NOT NULL,
        CONSTRAINT [PK_announcements] PRIMARY KEY ([id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20270101033200_FirstTables'
)
BEGIN
    CREATE TABLE [audit_log] (
        [id] bigint NOT NULL IDENTITY,
        [who] nvarchar(80) NOT NULL,
        [action] nvarchar(60) NOT NULL,
        [target] nvarchar(200) NOT NULL,
        [before_value] nvarchar(max) NOT NULL,
        [after_value] nvarchar(max) NOT NULL,
        [created_date] datetime2(0) NOT NULL,
        [created_by] varchar(40) NOT NULL,
        [modified_date] datetime2(0) NULL,
        [modified_by] varchar(40) NULL,
        [is_active] bit NOT NULL,
        CONSTRAINT [PK_audit_log] PRIMARY KEY ([id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20270101033200_FirstTables'
)
BEGIN
    CREATE TABLE [one_time_codes] (
        [id] bigint NOT NULL IDENTITY,
        [mobile] char(10) NOT NULL,
        [code_hash] varchar(200) NOT NULL,
        [sent_at] datetime2(0) NOT NULL,
        [expires_at] datetime2(0) NOT NULL,
        [tries] int NOT NULL,
        [used_at] datetime2(0) NULL,
        [created_date] datetime2(0) NOT NULL,
        [created_by] varchar(40) NOT NULL,
        [modified_date] datetime2(0) NULL,
        [modified_by] varchar(40) NULL,
        [is_active] bit NOT NULL,
        CONSTRAINT [PK_one_time_codes] PRIMARY KEY ([id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20270101033200_FirstTables'
)
BEGIN
    CREATE TABLE [pictures] (
        [id] varchar(40) NOT NULL,
        [file_url] nvarchar(300) NOT NULL,
        [credit] nvarchar(80) NOT NULL,
        [in_gallery] bit NOT NULL,
        [name_en] nvarchar(60) NOT NULL,
        [name_ta] nvarchar(60) NOT NULL,
        [created_date] datetime2(0) NOT NULL,
        [created_by] varchar(40) NOT NULL,
        [modified_date] datetime2(0) NULL,
        [modified_by] varchar(40) NULL,
        [is_active] bit NOT NULL,
        CONSTRAINT [PK_pictures] PRIMARY KEY ([id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20270101033200_FirstTables'
)
BEGIN
    CREATE TABLE [roles] (
        [id] varchar(40) NOT NULL,
        [name_ta] nvarchar(60) NOT NULL,
        [name_en] nvarchar(60) NOT NULL,
        [built_in] bit NOT NULL,
        [created_date] datetime2(0) NOT NULL,
        [created_by] varchar(40) NOT NULL,
        [modified_date] datetime2(0) NULL,
        [modified_by] varchar(40) NULL,
        [is_active] bit NOT NULL,
        CONSTRAINT [PK_roles] PRIMARY KEY ([id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20270101033200_FirstTables'
)
BEGIN
    CREATE TABLE [services] (
        [id] varchar(40) NOT NULL,
        [contribution] decimal(10,2) NOT NULL,
        [capacity] int NOT NULL,
        [description_en] nvarchar(1000) NOT NULL,
        [description_ta] nvarchar(1000) NOT NULL,
        [name_en] nvarchar(120) NOT NULL,
        [name_ta] nvarchar(120) NOT NULL,
        [created_date] datetime2(0) NOT NULL,
        [created_by] varchar(40) NOT NULL,
        [modified_date] datetime2(0) NULL,
        [modified_by] varchar(40) NULL,
        [is_active] bit NOT NULL,
        CONSTRAINT [PK_services] PRIMARY KEY ([id]),
        CONSTRAINT [ck_services_numbers] CHECK (contribution >= 0 AND capacity >= 1)
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20270101033200_FirstTables'
)
BEGIN
    CREATE TABLE [settings] (
        [id] int NOT NULL,
        [max_people] int NOT NULL,
        [cancel_hours] int NOT NULL,
        [services_enabled] bit NOT NULL,
        [retention_days] int NOT NULL,
        [created_date] datetime2(0) NOT NULL,
        [created_by] varchar(40) NOT NULL,
        [modified_date] datetime2(0) NULL,
        [modified_by] varchar(40) NULL,
        [is_active] bit NOT NULL,
        CONSTRAINT [PK_settings] PRIMARY KEY ([id]),
        CONSTRAINT [ck_settings_numbers] CHECK (max_people >= 1 AND cancel_hours >= 0 AND retention_days >= 1),
        CONSTRAINT [ck_settings_one_row] CHECK (id = 1)
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20270101033200_FirstTables'
)
BEGIN
    CREATE TABLE [temple] (
        [id] int NOT NULL,
        [phone] varchar(20) NOT NULL,
        [map_url] nvarchar(500) NOT NULL,
        [address_en] nvarchar(300) NOT NULL,
        [address_ta] nvarchar(300) NOT NULL,
        [deity_en] nvarchar(2000) NOT NULL,
        [deity_ta] nvarchar(2000) NOT NULL,
        [history_en] nvarchar(4000) NOT NULL,
        [history_ta] nvarchar(4000) NOT NULL,
        [name_en] nvarchar(120) NOT NULL,
        [name_ta] nvarchar(120) NOT NULL,
        [place_en] nvarchar(120) NOT NULL,
        [place_ta] nvarchar(120) NOT NULL,
        [created_date] datetime2(0) NOT NULL,
        [created_by] varchar(40) NOT NULL,
        [modified_date] datetime2(0) NULL,
        [modified_by] varchar(40) NULL,
        [is_active] bit NOT NULL,
        CONSTRAINT [PK_temple] PRIMARY KEY ([id]),
        CONSTRAINT [ck_temple_one_row] CHECK (id = 1)
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20270101033200_FirstTables'
)
BEGIN
    CREATE TABLE [festivals] (
        [id] varchar(40) NOT NULL,
        [picture_id] varchar(40) NULL,
        [status] varchar(20) NOT NULL,
        [needs_approval] bit NOT NULL,
        [description_en] nvarchar(1000) NOT NULL,
        [description_ta] nvarchar(1000) NOT NULL,
        [instructions_en] nvarchar(1000) NOT NULL,
        [instructions_ta] nvarchar(1000) NOT NULL,
        [name_en] nvarchar(120) NOT NULL,
        [name_ta] nvarchar(120) NOT NULL,
        [created_date] datetime2(0) NOT NULL,
        [created_by] varchar(40) NOT NULL,
        [modified_date] datetime2(0) NULL,
        [modified_by] varchar(40) NULL,
        [is_active] bit NOT NULL,
        CONSTRAINT [PK_festivals] PRIMARY KEY ([id]),
        CONSTRAINT [ck_festivals_status] CHECK (status IN ('draft', 'published')),
        CONSTRAINT [FK_festivals_pictures_picture_id] FOREIGN KEY ([picture_id]) REFERENCES [pictures] ([id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20270101033200_FirstTables'
)
BEGIN
    CREATE TABLE [role_areas] (
        [role_id] varchar(40) NOT NULL,
        [area] varchar(20) NOT NULL,
        [created_date] datetime2(0) NOT NULL,
        [created_by] varchar(40) NOT NULL,
        [modified_date] datetime2(0) NULL,
        [modified_by] varchar(40) NULL,
        [is_active] bit NOT NULL,
        CONSTRAINT [PK_role_areas] PRIMARY KEY ([role_id], [area]),
        CONSTRAINT [ck_role_areas_area] CHECK (area IN ('dashboard', 'festivals', 'pictures', 'slots', 'bookings', 'reports', 'services', 'notices', 'settings', 'users', 'roles', 'gate')),
        CONSTRAINT [FK_role_areas_roles_role_id] FOREIGN KEY ([role_id]) REFERENCES [roles] ([id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20270101033200_FirstTables'
)
BEGIN
    CREATE TABLE [users] (
        [id] varchar(40) NOT NULL,
        [name] nvarchar(80) NOT NULL,
        [username] varchar(30) NOT NULL,
        [password_hash] varchar(200) NOT NULL,
        [token_version] int NOT NULL,
        [role_id] varchar(40) NOT NULL,
        [photo_url] nvarchar(300) NULL,
        [created_date] datetime2(0) NOT NULL,
        [created_by] varchar(40) NOT NULL,
        [modified_date] datetime2(0) NULL,
        [modified_by] varchar(40) NULL,
        [is_active] bit NOT NULL,
        CONSTRAINT [PK_users] PRIMARY KEY ([id]),
        CONSTRAINT [FK_users_roles_role_id] FOREIGN KEY ([role_id]) REFERENCES [roles] ([id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20270101033200_FirstTables'
)
BEGIN
    CREATE TABLE [service_dates] (
        [service_id] varchar(40) NOT NULL,
        [service_date] date NOT NULL,
        [created_date] datetime2(0) NOT NULL,
        [created_by] varchar(40) NOT NULL,
        [modified_date] datetime2(0) NULL,
        [modified_by] varchar(40) NULL,
        [is_active] bit NOT NULL,
        CONSTRAINT [PK_service_dates] PRIMARY KEY ([service_id], [service_date]),
        CONSTRAINT [FK_service_dates_services_service_id] FOREIGN KEY ([service_id]) REFERENCES [services] ([id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20270101033200_FirstTables'
)
BEGIN
    CREATE TABLE [temple_hours] (
        [id] int NOT NULL IDENTITY,
        [temple_id] int NOT NULL,
        [from_time] time(0) NOT NULL,
        [to_time] time(0) NOT NULL,
        [label_en] nvarchar(60) NOT NULL,
        [label_ta] nvarchar(60) NOT NULL,
        [created_date] datetime2(0) NOT NULL,
        [created_by] varchar(40) NOT NULL,
        [modified_date] datetime2(0) NULL,
        [modified_by] varchar(40) NULL,
        [is_active] bit NOT NULL,
        CONSTRAINT [PK_temple_hours] PRIMARY KEY ([id]),
        CONSTRAINT [ck_temple_hours_order] CHECK (to_time > from_time),
        CONSTRAINT [FK_temple_hours_temple_temple_id] FOREIGN KEY ([temple_id]) REFERENCES [temple] ([id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20270101033200_FirstTables'
)
BEGIN
    CREATE TABLE [festival_activities] (
        [festival_id] varchar(40) NOT NULL,
        [position] int NOT NULL,
        [text_en] nvarchar(200) NOT NULL,
        [text_ta] nvarchar(200) NOT NULL,
        [created_date] datetime2(0) NOT NULL,
        [created_by] varchar(40) NOT NULL,
        [modified_date] datetime2(0) NULL,
        [modified_by] varchar(40) NULL,
        [is_active] bit NOT NULL,
        CONSTRAINT [PK_festival_activities] PRIMARY KEY ([festival_id], [position]),
        CONSTRAINT [FK_festival_activities_festivals_festival_id] FOREIGN KEY ([festival_id]) REFERENCES [festivals] ([id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20270101033200_FirstTables'
)
BEGIN
    CREATE TABLE [festival_dates] (
        [festival_id] varchar(40) NOT NULL,
        [visit_date] date NOT NULL,
        [is_open] bit NOT NULL,
        [closes_at] datetime2(0) NOT NULL,
        [created_date] datetime2(0) NOT NULL,
        [created_by] varchar(40) NOT NULL,
        [modified_date] datetime2(0) NULL,
        [modified_by] varchar(40) NULL,
        [is_active] bit NOT NULL,
        CONSTRAINT [PK_festival_dates] PRIMARY KEY ([festival_id], [visit_date]),
        CONSTRAINT [FK_festival_dates_festivals_festival_id] FOREIGN KEY ([festival_id]) REFERENCES [festivals] ([id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20270101033200_FirstTables'
)
BEGIN
    CREATE TABLE [service_bookings] (
        [ref] varchar(12) NOT NULL,
        [request_key] varchar(40) NOT NULL,
        [service_id] varchar(40) NOT NULL,
        [service_date] date NOT NULL,
        [name] nvarchar(80) NULL,
        [mobile] char(10) NULL,
        [status] varchar(20) NOT NULL,
        [created_date] datetime2(0) NOT NULL,
        [created_by] varchar(40) NOT NULL,
        [modified_date] datetime2(0) NULL,
        [modified_by] varchar(40) NULL,
        [is_active] bit NOT NULL,
        CONSTRAINT [PK_service_bookings] PRIMARY KEY ([ref]),
        CONSTRAINT [ck_service_bookings_status] CHECK (status IN ('confirmed', 'cancelled')),
        CONSTRAINT [FK_service_bookings_service_dates_service_id_service_date] FOREIGN KEY ([service_id], [service_date]) REFERENCES [service_dates] ([service_id], [service_date]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20270101033200_FirstTables'
)
BEGIN
    CREATE TABLE [slots] (
        [id] varchar(40) NOT NULL,
        [festival_id] varchar(40) NOT NULL,
        [visit_date] date NOT NULL,
        [start_time] time(0) NOT NULL,
        [end_time] time(0) NOT NULL,
        [capacity] int NOT NULL,
        [walk_in_quota] int NOT NULL,
        [walk_ins] int NOT NULL,
        [is_open] bit NOT NULL,
        [created_date] datetime2(0) NOT NULL,
        [created_by] varchar(40) NOT NULL,
        [modified_date] datetime2(0) NULL,
        [modified_by] varchar(40) NULL,
        [is_active] bit NOT NULL,
        CONSTRAINT [PK_slots] PRIMARY KEY ([id]),
        CONSTRAINT [ck_slots_capacity] CHECK (capacity >= 1),
        CONSTRAINT [ck_slots_order] CHECK (end_time > start_time),
        CONSTRAINT [ck_slots_walk_ins] CHECK (walk_ins >= 0 AND walk_ins <= walk_in_quota),
        CONSTRAINT [FK_slots_festival_dates_festival_id_visit_date] FOREIGN KEY ([festival_id], [visit_date]) REFERENCES [festival_dates] ([festival_id], [visit_date]) ON DELETE NO ACTION,
        CONSTRAINT [FK_slots_festivals_festival_id] FOREIGN KEY ([festival_id]) REFERENCES [festivals] ([id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20270101033200_FirstTables'
)
BEGIN
    CREATE TABLE [bookings] (
        [ref] varchar(12) NOT NULL,
        [request_key] varchar(40) NOT NULL,
        [slot_id] varchar(40) NOT NULL,
        [festival_id] varchar(40) NOT NULL,
        [visit_date] date NOT NULL,
        [name] nvarchar(80) NULL,
        [mobile] char(10) NULL,
        [email] nvarchar(120) NULL,
        [note] nvarchar(200) NULL,
        [people] int NOT NULL,
        [needs_help] bit NOT NULL,
        [status] varchar(20) NOT NULL,
        [checked_in_at] datetime2(0) NULL,
        [people_came] int NULL,
        [cancel_reason] nvarchar(200) NULL,
        [created_date] datetime2(0) NOT NULL,
        [created_by] varchar(40) NOT NULL,
        [modified_date] datetime2(0) NULL,
        [modified_by] varchar(40) NULL,
        [is_active] bit NOT NULL,
        CONSTRAINT [PK_bookings] PRIMARY KEY ([ref]),
        CONSTRAINT [ck_bookings_came] CHECK (people_came >= 1 AND people_came <= people),
        CONSTRAINT [ck_bookings_people] CHECK (people >= 1),
        CONSTRAINT [ck_bookings_status] CHECK (status IN ('pending', 'confirmed', 'checkedin', 'cancelled', 'rejected')),
        CONSTRAINT [FK_bookings_slots_slot_id] FOREIGN KEY ([slot_id]) REFERENCES [slots] ([id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20270101033200_FirstTables'
)
BEGIN
    CREATE INDEX [ix_audit_log_created_date] ON [audit_log] ([created_date]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20270101033200_FirstTables'
)
BEGIN
    CREATE INDEX [ix_bookings_day] ON [bookings] ([visit_date], [status]) INCLUDE ([festival_id], [slot_id], [people], [people_came]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20270101033200_FirstTables'
)
BEGIN
    CREATE INDEX [ix_bookings_mobile] ON [bookings] ([mobile]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20270101033200_FirstTables'
)
BEGIN
    CREATE INDEX [ix_bookings_slot] ON [bookings] ([slot_id], [status]) INCLUDE ([people], [people_came]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20270101033200_FirstTables'
)
BEGIN
    EXEC(N'CREATE UNIQUE INDEX [ux_bookings_one_active] ON [bookings] ([festival_id], [visit_date], [mobile]) WHERE status IN (''pending'', ''confirmed'', ''checkedin'') AND mobile IS NOT NULL');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20270101033200_FirstTables'
)
BEGIN
    CREATE UNIQUE INDEX [ux_bookings_request_key] ON [bookings] ([request_key]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20270101033200_FirstTables'
)
BEGIN
    CREATE INDEX [IX_festivals_picture_id] ON [festivals] ([picture_id]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20270101033200_FirstTables'
)
BEGIN
    CREATE INDEX [ix_one_time_codes_mobile] ON [one_time_codes] ([mobile], [sent_at]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20270101033200_FirstTables'
)
BEGIN
    EXEC(N'CREATE UNIQUE INDEX [ux_roles_name_en] ON [roles] ([name_en]) WHERE is_active = 1');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20270101033200_FirstTables'
)
BEGIN
    EXEC(N'CREATE UNIQUE INDEX [ux_roles_name_ta] ON [roles] ([name_ta]) WHERE is_active = 1');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20270101033200_FirstTables'
)
BEGIN
    CREATE INDEX [ix_service_bookings_day] ON [service_bookings] ([service_id], [service_date], [status]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20270101033200_FirstTables'
)
BEGIN
    EXEC(N'CREATE UNIQUE INDEX [ux_service_bookings_one_active] ON [service_bookings] ([service_id], [service_date], [mobile]) WHERE status = ''confirmed'' AND mobile IS NOT NULL');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20270101033200_FirstTables'
)
BEGIN
    CREATE UNIQUE INDEX [ux_service_bookings_request_key] ON [service_bookings] ([request_key]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20270101033200_FirstTables'
)
BEGIN
    CREATE INDEX [IX_slots_festival_id_visit_date] ON [slots] ([festival_id], [visit_date]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20270101033200_FirstTables'
)
BEGIN
    CREATE INDEX [IX_temple_hours_temple_id] ON [temple_hours] ([temple_id]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20270101033200_FirstTables'
)
BEGIN
    CREATE INDEX [IX_users_role_id] ON [users] ([role_id]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20270101033200_FirstTables'
)
BEGIN
    CREATE UNIQUE INDEX [ux_users_username] ON [users] ([username]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20270101033200_FirstTables'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20270101033200_FirstTables', N'10.0.16');
END;

COMMIT;
GO

