-- ============================================================
-- InteriorHub AI - Azure SQL Database Schema
-- Complete DDL with all 16 tables, indexes, and constraints
-- Compatible with Azure SQL Database (SQL Server 2019+)
-- ============================================================

-- ─── Extensions / Settings ────────────────────────────────────────────────────
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

-- ─── Drop tables if exist (for clean reinstall) ────────────────────────────────
IF OBJECT_ID('dbo.Reports', 'U') IS NOT NULL DROP TABLE dbo.Reports;
IF OBJECT_ID('dbo.Payments', 'U') IS NOT NULL DROP TABLE dbo.Payments;
IF OBJECT_ID('dbo.Reviews', 'U') IS NOT NULL DROP TABLE dbo.Reviews;
IF OBJECT_ID('dbo.Notifications', 'U') IS NOT NULL DROP TABLE dbo.Notifications;
IF OBJECT_ID('dbo.Messages', 'U') IS NOT NULL DROP TABLE dbo.Messages;
IF OBJECT_ID('dbo.Chats', 'U') IS NOT NULL DROP TABLE dbo.Chats;
IF OBJECT_ID('dbo.Recommendations', 'U') IS NOT NULL DROP TABLE dbo.Recommendations;
IF OBJECT_ID('dbo.UploadedImages', 'U') IS NOT NULL DROP TABLE dbo.UploadedImages;
IF OBJECT_ID('dbo.Portfolios', 'U') IS NOT NULL DROP TABLE dbo.Portfolios;
IF OBJECT_ID('dbo.OrderItems', 'U') IS NOT NULL DROP TABLE dbo.OrderItems;
IF OBJECT_ID('dbo.Orders', 'U') IS NOT NULL DROP TABLE dbo.Orders;
IF OBJECT_ID('dbo.Products', 'U') IS NOT NULL DROP TABLE dbo.Products;
IF OBJECT_ID('dbo.Categories', 'U') IS NOT NULL DROP TABLE dbo.Categories;
IF OBJECT_ID('dbo.Appointments', 'U') IS NOT NULL DROP TABLE dbo.Appointments;
IF OBJECT_ID('dbo.Designers', 'U') IS NOT NULL DROP TABLE dbo.Designers;
IF OBJECT_ID('dbo.Users', 'U') IS NOT NULL DROP TABLE dbo.Users;
GO

-- ─── Table: Users ─────────────────────────────────────────────────────────────
CREATE TABLE dbo.Users (
    id                  INT IDENTITY(1,1) PRIMARY KEY,
    name                NVARCHAR(100)   NOT NULL,
    email               NVARCHAR(255)   NOT NULL UNIQUE,
    password_hash       NVARCHAR(255)   NOT NULL,
    role                NVARCHAR(20)    NOT NULL DEFAULT 'user'    -- 'user','designer','admin'
                        CHECK (role IN ('user', 'designer', 'admin')),
    phone               NVARCHAR(20)    NULL,
    avatar_url          NVARCHAR(500)   NULL,
    avatar_blob_name    NVARCHAR(500)   NULL,
    is_verified         BIT             NOT NULL DEFAULT 0,
    is_active           BIT             NOT NULL DEFAULT 1,
    verification_token  NVARCHAR(255)   NULL,
    reset_token         NVARCHAR(255)   NULL,
    reset_token_expires DATETIME2       NULL,
    refresh_token       NVARCHAR(500)   NULL,
    last_login          DATETIME2       NULL,
    preferred_language  NVARCHAR(10)    NOT NULL DEFAULT 'en',
    theme_preference    NVARCHAR(10)    NOT NULL DEFAULT 'light',
    push_token          NVARCHAR(500)   NULL,    -- Azure Notification Hub device token
    created_at          DATETIME2       NOT NULL DEFAULT GETUTCDATE(),
    updated_at          DATETIME2       NOT NULL DEFAULT GETUTCDATE()
);

CREATE INDEX IX_Users_email ON dbo.Users(email);
CREATE INDEX IX_Users_role  ON dbo.Users(role);
GO

-- ─── Table: Designers ─────────────────────────────────────────────────────────
CREATE TABLE dbo.Designers (
    id                  INT IDENTITY(1,1) PRIMARY KEY,
    user_id             INT             NOT NULL UNIQUE REFERENCES dbo.Users(id) ON DELETE CASCADE,
    bio                 NVARCHAR(MAX)   NULL,
    specialization      NVARCHAR(500)   NULL,    -- JSON array: ["modern","minimalist"]
    experience_years    INT             NOT NULL DEFAULT 0,
    hourly_rate         DECIMAL(10,2)   NOT NULL DEFAULT 0,
    rating              DECIMAL(3,2)    NOT NULL DEFAULT 0,
    total_reviews       INT             NOT NULL DEFAULT 0,
    total_consultations INT             NOT NULL DEFAULT 0,
    is_approved         BIT             NOT NULL DEFAULT 0,
    is_available        BIT             NOT NULL DEFAULT 1,
    availability_json   NVARCHAR(MAX)   NULL,    -- JSON weekly schedule
    portfolio_cover_url NVARCHAR(500)   NULL,
    website_url         NVARCHAR(500)   NULL,
    linkedin_url        NVARCHAR(500)   NULL,
    location            NVARCHAR(200)   NULL,
    languages           NVARCHAR(500)   NULL,    -- JSON array: ["en","es"]
    total_earnings      DECIMAL(12,2)   NOT NULL DEFAULT 0,
    acs_user_id         NVARCHAR(255)   NULL,    -- Azure Communication Services user ID
    created_at          DATETIME2       NOT NULL DEFAULT GETUTCDATE(),
    updated_at          DATETIME2       NOT NULL DEFAULT GETUTCDATE()
);

CREATE INDEX IX_Designers_user_id    ON dbo.Designers(user_id);
CREATE INDEX IX_Designers_rating     ON dbo.Designers(rating DESC);
CREATE INDEX IX_Designers_is_approved ON dbo.Designers(is_approved);
GO

-- ─── Table: Appointments ──────────────────────────────────────────────────────
CREATE TABLE dbo.Appointments (
    id                  INT IDENTITY(1,1) PRIMARY KEY,
    user_id             INT             NOT NULL REFERENCES dbo.Users(id),
    designer_id         INT             NOT NULL REFERENCES dbo.Designers(id),
    appointment_date    DATE            NOT NULL,
    time_slot           NVARCHAR(20)    NOT NULL,   -- e.g. "10:00-11:00"
    status              NVARCHAR(20)    NOT NULL DEFAULT 'pending'
                        CHECK (status IN ('pending','confirmed','in_progress','completed','cancelled')),
    consultation_type   NVARCHAR(20)    NOT NULL DEFAULT 'video'
                        CHECK (consultation_type IN ('video','in_person','chat')),
    meeting_link        NVARCHAR(500)   NULL,
    acs_room_id         NVARCHAR(255)   NULL,   -- Azure Communication Services room
    notes               NVARCHAR(MAX)   NULL,
    user_notes          NVARCHAR(MAX)   NULL,
    budget_range        NVARCHAR(100)   NULL,   -- e.g. "$5000-$10000"
    room_type           NVARCHAR(100)   NULL,   -- e.g. "Living Room"
    cancellation_reason NVARCHAR(MAX)   NULL,
    fee                 DECIMAL(10,2)   NOT NULL DEFAULT 0,
    is_paid             BIT             NOT NULL DEFAULT 0,
    created_at          DATETIME2       NOT NULL DEFAULT GETUTCDATE(),
    updated_at          DATETIME2       NOT NULL DEFAULT GETUTCDATE()
);

CREATE INDEX IX_Appointments_user_id     ON dbo.Appointments(user_id);
CREATE INDEX IX_Appointments_designer_id ON dbo.Appointments(designer_id);
CREATE INDEX IX_Appointments_date        ON dbo.Appointments(appointment_date);
CREATE INDEX IX_Appointments_status      ON dbo.Appointments(status);
GO

-- ─── Table: UploadedImages ────────────────────────────────────────────────────
CREATE TABLE dbo.UploadedImages (
    id                  INT IDENTITY(1,1) PRIMARY KEY,
    user_id             INT             NOT NULL REFERENCES dbo.Users(id),
    appointment_id      INT             NULL REFERENCES dbo.Appointments(id),
    image_url           NVARCHAR(500)   NOT NULL,
    blob_name           NVARCHAR(500)   NOT NULL,
    original_name       NVARCHAR(255)   NULL,
    file_size           INT             NOT NULL DEFAULT 0,  -- bytes
    width               INT             NULL,
    height              INT             NULL,
    is_before           BIT             NOT NULL DEFAULT 1,  -- before=1, after=0
    room_type           NVARCHAR(100)   NULL,
    description         NVARCHAR(500)   NULL,
    created_at          DATETIME2       NOT NULL DEFAULT GETUTCDATE()
);

CREATE INDEX IX_UploadedImages_user_id        ON dbo.UploadedImages(user_id);
CREATE INDEX IX_UploadedImages_appointment_id ON dbo.UploadedImages(appointment_id);
GO

-- ─── Table: Portfolios ────────────────────────────────────────────────────────
CREATE TABLE dbo.Portfolios (
    id                  INT IDENTITY(1,1) PRIMARY KEY,
    designer_id         INT             NOT NULL REFERENCES dbo.Designers(id) ON DELETE CASCADE,
    title               NVARCHAR(200)   NOT NULL,
    description         NVARCHAR(MAX)   NULL,
    image_url           NVARCHAR(500)   NOT NULL,
    blob_name           NVARCHAR(500)   NOT NULL,
    style_tags          NVARCHAR(500)   NULL,   -- JSON: ["modern","scandinavian"]
    room_type           NVARCHAR(100)   NULL,
    project_cost        DECIMAL(12,2)   NULL,
    project_year        INT             NULL,
    is_featured         BIT             NOT NULL DEFAULT 0,
    display_order       INT             NOT NULL DEFAULT 0,
    created_at          DATETIME2       NOT NULL DEFAULT GETUTCDATE()
);

CREATE INDEX IX_Portfolios_designer_id ON dbo.Portfolios(designer_id);
GO

-- ─── Table: Recommendations ───────────────────────────────────────────────────
CREATE TABLE dbo.Recommendations (
    id                  INT IDENTITY(1,1) PRIMARY KEY,
    appointment_id      INT             NOT NULL REFERENCES dbo.Appointments(id) ON DELETE CASCADE,
    designer_id         INT             NOT NULL REFERENCES dbo.Designers(id),
    moodboard_url       NVARCHAR(500)   NULL,
    color_palette       NVARCHAR(MAX)   NULL,   -- JSON: [{name:"...",hex:"#..."}]
    furniture_suggestions NVARCHAR(MAX) NULL,   -- JSON array
    lighting_suggestions  NVARCHAR(MAX) NULL,
    flooring_suggestions  NVARCHAR(MAX) NULL,
    paint_suggestions     NVARCHAR(MAX) NULL,
    style_description   NVARCHAR(MAX)   NULL,
    estimated_budget    DECIMAL(12,2)   NULL,
    budget_breakdown    NVARCHAR(MAX)   NULL,   -- JSON
    timeline_weeks      INT             NULL,
    ai_analysis         NVARCHAR(MAX)   NULL,   -- GPT-4 Vision analysis result
    ai_engine_used      NVARCHAR(50)    NOT NULL DEFAULT 'rule-based',
    pdf_url             NVARCHAR(500)   NULL,
    pdf_blob_name       NVARCHAR(500)   NULL,
    is_shared_with_user BIT             NOT NULL DEFAULT 0,
    created_at          DATETIME2       NOT NULL DEFAULT GETUTCDATE(),
    updated_at          DATETIME2       NOT NULL DEFAULT GETUTCDATE()
);

CREATE INDEX IX_Recommendations_appointment_id ON dbo.Recommendations(appointment_id);
GO

-- ─── Table: Categories ───────────────────────────────────────────────────────
CREATE TABLE dbo.Categories (
    id                  INT IDENTITY(1,1) PRIMARY KEY,
    name                NVARCHAR(100)   NOT NULL UNIQUE,
    slug                NVARCHAR(100)   NOT NULL UNIQUE,
    description         NVARCHAR(500)   NULL,
    icon                NVARCHAR(100)   NULL,   -- lucide icon name
    image_url           NVARCHAR(500)   NULL,
    display_order       INT             NOT NULL DEFAULT 0,
    is_active           BIT             NOT NULL DEFAULT 1,
    created_at          DATETIME2       NOT NULL DEFAULT GETUTCDATE()
);

CREATE INDEX IX_Categories_slug ON dbo.Categories(slug);
GO

-- ─── Table: Products ─────────────────────────────────────────────────────────
CREATE TABLE dbo.Products (
    id                  INT IDENTITY(1,1) PRIMARY KEY,
    category_id         INT             NOT NULL REFERENCES dbo.Categories(id),
    name                NVARCHAR(200)   NOT NULL,
    slug                NVARCHAR(200)   NOT NULL UNIQUE,
    description         NVARCHAR(MAX)   NULL,
    brand               NVARCHAR(100)   NULL,
    sku                 NVARCHAR(100)   NULL UNIQUE,
    price               DECIMAL(10,2)   NOT NULL,
    compare_price       DECIMAL(10,2)   NULL,   -- Original price for discount display
    stock               INT             NOT NULL DEFAULT 0,
    image_url           NVARCHAR(500)   NULL,
    images_json         NVARCHAR(MAX)   NULL,   -- JSON array of image URLs
    specifications      NVARCHAR(MAX)   NULL,   -- JSON key-value pairs
    weight_kg           DECIMAL(6,2)    NULL,
    dimensions          NVARCHAR(200)   NULL,   -- e.g. "120x60x75 cm"
    color_options       NVARCHAR(MAX)   NULL,   -- JSON array
    material            NVARCHAR(200)   NULL,
    tags                NVARCHAR(500)   NULL,   -- JSON array
    rating              DECIMAL(3,2)    NOT NULL DEFAULT 0,
    review_count        INT             NOT NULL DEFAULT 0,
    is_active           BIT             NOT NULL DEFAULT 1,
    is_featured         BIT             NOT NULL DEFAULT 0,
    created_at          DATETIME2       NOT NULL DEFAULT GETUTCDATE(),
    updated_at          DATETIME2       NOT NULL DEFAULT GETUTCDATE()
);

CREATE INDEX IX_Products_category_id ON dbo.Products(category_id);
CREATE INDEX IX_Products_slug        ON dbo.Products(slug);
CREATE INDEX IX_Products_is_active   ON dbo.Products(is_active);
CREATE INDEX IX_Products_is_featured ON dbo.Products(is_featured);
GO

-- ─── Table: Orders ───────────────────────────────────────────────────────────
CREATE TABLE dbo.Orders (
    id                  INT IDENTITY(1,1) PRIMARY KEY,
    user_id             INT             NOT NULL REFERENCES dbo.Users(id),
    order_number        NVARCHAR(50)    NOT NULL UNIQUE,
    status              NVARCHAR(30)    NOT NULL DEFAULT 'pending'
                        CHECK (status IN ('pending','payment_pending','confirmed','processing',
                                          'shipped','delivered','cancelled','refunded')),
    subtotal            DECIMAL(12,2)   NOT NULL DEFAULT 0,
    shipping_cost       DECIMAL(10,2)   NOT NULL DEFAULT 0,
    tax_amount          DECIMAL(10,2)   NOT NULL DEFAULT 0,
    discount_amount     DECIMAL(10,2)   NOT NULL DEFAULT 0,
    total_amount        DECIMAL(12,2)   NOT NULL DEFAULT 0,
    shipping_address    NVARCHAR(MAX)   NULL,   -- JSON
    billing_address     NVARCHAR(MAX)   NULL,   -- JSON
    tracking_number     NVARCHAR(200)   NULL,
    notes               NVARCHAR(MAX)   NULL,
    stripe_payment_intent_id NVARCHAR(255) NULL,
    created_at          DATETIME2       NOT NULL DEFAULT GETUTCDATE(),
    updated_at          DATETIME2       NOT NULL DEFAULT GETUTCDATE()
);

CREATE INDEX IX_Orders_user_id      ON dbo.Orders(user_id);
CREATE INDEX IX_Orders_status       ON dbo.Orders(status);
CREATE INDEX IX_Orders_order_number ON dbo.Orders(order_number);
GO

-- ─── Table: OrderItems ────────────────────────────────────────────────────────
CREATE TABLE dbo.OrderItems (
    id                  INT IDENTITY(1,1) PRIMARY KEY,
    order_id            INT             NOT NULL REFERENCES dbo.Orders(id) ON DELETE CASCADE,
    product_id          INT             NOT NULL REFERENCES dbo.Products(id),
    quantity            INT             NOT NULL DEFAULT 1,
    unit_price          DECIMAL(10,2)   NOT NULL,
    total_price         DECIMAL(10,2)   NOT NULL,
    product_snapshot    NVARCHAR(MAX)   NULL    -- JSON snapshot of product at time of order
);

CREATE INDEX IX_OrderItems_order_id ON dbo.OrderItems(order_id);
GO

-- ─── Table: Chats ─────────────────────────────────────────────────────────────
CREATE TABLE dbo.Chats (
    id                  INT IDENTITY(1,1) PRIMARY KEY,
    user_id             INT             NOT NULL REFERENCES dbo.Users(id),
    designer_id         INT             NOT NULL REFERENCES dbo.Designers(id),
    appointment_id      INT             NULL REFERENCES dbo.Appointments(id),
    last_message        NVARCHAR(500)   NULL,
    last_message_at     DATETIME2       NULL,
    user_unread_count   INT             NOT NULL DEFAULT 0,
    designer_unread_count INT           NOT NULL DEFAULT 0,
    is_active           BIT             NOT NULL DEFAULT 1,
    created_at          DATETIME2       NOT NULL DEFAULT GETUTCDATE(),
    CONSTRAINT UQ_Chat_User_Designer UNIQUE (user_id, designer_id)
);

CREATE INDEX IX_Chats_user_id     ON dbo.Chats(user_id);
CREATE INDEX IX_Chats_designer_id ON dbo.Chats(designer_id);
GO

-- ─── Table: Messages ──────────────────────────────────────────────────────────
CREATE TABLE dbo.Messages (
    id                  INT IDENTITY(1,1) PRIMARY KEY,
    chat_id             INT             NOT NULL REFERENCES dbo.Chats(id) ON DELETE CASCADE,
    sender_id           INT             NOT NULL REFERENCES dbo.Users(id),
    content             NVARCHAR(MAX)   NOT NULL,
    message_type        NVARCHAR(20)    NOT NULL DEFAULT 'text'
                        CHECK (message_type IN ('text','image','file','system')),
    attachment_url      NVARCHAR(500)   NULL,
    attachment_name     NVARCHAR(255)   NULL,
    is_read             BIT             NOT NULL DEFAULT 0,
    read_at             DATETIME2       NULL,
    is_deleted          BIT             NOT NULL DEFAULT 0,
    sent_at             DATETIME2       NOT NULL DEFAULT GETUTCDATE()
);

CREATE INDEX IX_Messages_chat_id   ON dbo.Messages(chat_id);
CREATE INDEX IX_Messages_sender_id ON dbo.Messages(sender_id);
CREATE INDEX IX_Messages_sent_at   ON dbo.Messages(sent_at);
GO

-- ─── Table: Notifications ─────────────────────────────────────────────────────
CREATE TABLE dbo.Notifications (
    id                  INT IDENTITY(1,1) PRIMARY KEY,
    user_id             INT             NOT NULL REFERENCES dbo.Users(id) ON DELETE CASCADE,
    title               NVARCHAR(200)   NOT NULL,
    body                NVARCHAR(500)   NOT NULL,
    type                NVARCHAR(50)    NOT NULL DEFAULT 'general'
                        CHECK (type IN ('general','appointment','chat','order','review',
                                        'recommendation','payment','system')),
    reference_id        INT             NULL,   -- related entity ID
    reference_type      NVARCHAR(50)    NULL,   -- 'appointment','order','chat', etc.
    is_read             BIT             NOT NULL DEFAULT 0,
    read_at             DATETIME2       NULL,
    action_url          NVARCHAR(500)   NULL,
    created_at          DATETIME2       NOT NULL DEFAULT GETUTCDATE()
);

CREATE INDEX IX_Notifications_user_id  ON dbo.Notifications(user_id);
CREATE INDEX IX_Notifications_is_read  ON dbo.Notifications(is_read);
CREATE INDEX IX_Notifications_type     ON dbo.Notifications(type);
GO

-- ─── Table: Reviews ───────────────────────────────────────────────────────────
CREATE TABLE dbo.Reviews (
    id                  INT IDENTITY(1,1) PRIMARY KEY,
    user_id             INT             NOT NULL REFERENCES dbo.Users(id),
    designer_id         INT             NOT NULL REFERENCES dbo.Designers(id),
    appointment_id      INT             NOT NULL REFERENCES dbo.Appointments(id),
    rating              TINYINT         NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment             NVARCHAR(MAX)   NULL,
    is_approved         BIT             NOT NULL DEFAULT 1,
    designer_reply      NVARCHAR(MAX)   NULL,
    designer_replied_at DATETIME2       NULL,
    created_at          DATETIME2       NOT NULL DEFAULT GETUTCDATE(),
    updated_at          DATETIME2       NOT NULL DEFAULT GETUTCDATE(),
    CONSTRAINT UQ_Review_User_Appointment UNIQUE (user_id, appointment_id)
);

CREATE INDEX IX_Reviews_designer_id    ON dbo.Reviews(designer_id);
CREATE INDEX IX_Reviews_appointment_id ON dbo.Reviews(appointment_id);
GO

-- ─── Table: Payments ──────────────────────────────────────────────────────────
CREATE TABLE dbo.Payments (
    id                  INT IDENTITY(1,1) PRIMARY KEY,
    order_id            INT             NULL REFERENCES dbo.Orders(id),
    appointment_id      INT             NULL REFERENCES dbo.Appointments(id),
    user_id             INT             NOT NULL REFERENCES dbo.Users(id),
    amount              DECIMAL(12,2)   NOT NULL,
    currency            NVARCHAR(10)    NOT NULL DEFAULT 'USD',
    payment_method      NVARCHAR(50)    NOT NULL DEFAULT 'card',
    payment_provider    NVARCHAR(50)    NOT NULL DEFAULT 'stripe',
    status              NVARCHAR(30)    NOT NULL DEFAULT 'pending'
                        CHECK (status IN ('pending','processing','completed','failed',
                                          'refunded','cancelled')),
    stripe_payment_intent_id NVARCHAR(255) NULL UNIQUE,
    stripe_charge_id         NVARCHAR(255) NULL,
    stripe_customer_id       NVARCHAR(255) NULL,
    failure_reason      NVARCHAR(500)   NULL,
    refund_amount       DECIMAL(12,2)   NULL,
    refund_reason       NVARCHAR(500)   NULL,
    metadata            NVARCHAR(MAX)   NULL,   -- JSON
    created_at          DATETIME2       NOT NULL DEFAULT GETUTCDATE(),
    updated_at          DATETIME2       NOT NULL DEFAULT GETUTCDATE()
);

CREATE INDEX IX_Payments_user_id    ON dbo.Payments(user_id);
CREATE INDEX IX_Payments_order_id   ON dbo.Payments(order_id);
CREATE INDEX IX_Payments_status     ON dbo.Payments(status);
GO

-- ─── Table: Reports ───────────────────────────────────────────────────────────
CREATE TABLE dbo.Reports (
    id                  INT IDENTITY(1,1) PRIMARY KEY,
    generated_by        INT             NOT NULL REFERENCES dbo.Users(id),
    type                NVARCHAR(100)   NOT NULL,  -- 'revenue','users','designers','orders'
    title               NVARCHAR(200)   NOT NULL,
    data                NVARCHAR(MAX)   NOT NULL,  -- JSON report payload
    date_from           DATE            NULL,
    date_to             DATE            NULL,
    file_url            NVARCHAR(500)   NULL,
    file_blob_name      NVARCHAR(500)   NULL,
    created_at          DATETIME2       NOT NULL DEFAULT GETUTCDATE()
);

CREATE INDEX IX_Reports_generated_by ON dbo.Reports(generated_by);
CREATE INDEX IX_Reports_type         ON dbo.Reports(type);
GO

-- ─── Useful Views ──────────────────────────────────────────────────────────────

-- Designer public profile view (joins Users + Designers)
CREATE VIEW dbo.vw_DesignerProfiles AS
SELECT
    d.id                AS designer_id,
    d.user_id,
    u.name,
    u.email,
    u.avatar_url,
    d.bio,
    d.specialization,
    d.experience_years,
    d.hourly_rate,
    d.rating,
    d.total_reviews,
    d.total_consultations,
    d.is_approved,
    d.is_available,
    d.portfolio_cover_url,
    d.location,
    d.languages,
    d.website_url,
    d.created_at
FROM dbo.Designers d
INNER JOIN dbo.Users u ON d.user_id = u.id
WHERE u.is_active = 1;
GO

-- Appointment details view
CREATE VIEW dbo.vw_AppointmentDetails AS
SELECT
    a.*,
    u.name        AS user_name,
    u.email       AS user_email,
    u.avatar_url  AS user_avatar,
    du.name       AS designer_name,
    du.avatar_url AS designer_avatar,
    d.hourly_rate AS designer_hourly_rate
FROM dbo.Appointments a
INNER JOIN dbo.Users u  ON a.user_id = u.id
INNER JOIN dbo.Designers d ON a.designer_id = d.id
INNER JOIN dbo.Users du ON d.user_id = du.id;
GO

PRINT 'InteriorHub AI database schema created successfully.';
GO
