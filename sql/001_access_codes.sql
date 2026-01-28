-- Access Codes Schema for CEO Personal OS
-- Run this migration on your Vercel Postgres database

-- Access codes table
CREATE TABLE IF NOT EXISTS access_codes (
    id SERIAL PRIMARY KEY,
    code VARCHAR(24) UNIQUE NOT NULL,           -- CEO-XXXX-XXXX-XXXX-XXXX format
    email VARCHAR(255) NOT NULL,
    customer_name VARCHAR(255),
    shopify_order_id VARCHAR(64) UNIQUE,

    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    redeemed_at TIMESTAMP WITH TIME ZONE,       -- First time code was used
    last_accessed_at TIMESTAMP WITH TIME ZONE,  -- Most recent access
    revoked_at TIMESTAMP WITH TIME ZONE,        -- If code was revoked

    -- Metadata
    redeemed_ip VARCHAR(45),                    -- IP that first redeemed (for fraud detection)
    notes TEXT                                   -- Admin notes
);

-- Sessions table (tracks active sessions)
CREATE TABLE IF NOT EXISTS access_sessions (
    id SERIAL PRIMARY KEY,
    access_code_id INTEGER REFERENCES access_codes(id) ON DELETE CASCADE,
    session_token VARCHAR(64) UNIQUE NOT NULL,
    ip_address VARCHAR(45),
    user_agent TEXT,

    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    revoked_at TIMESTAMP WITH TIME ZONE
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_access_codes_code ON access_codes(code);
CREATE INDEX IF NOT EXISTS idx_access_codes_email ON access_codes(email);
CREATE INDEX IF NOT EXISTS idx_access_codes_shopify_order ON access_codes(shopify_order_id);
CREATE INDEX IF NOT EXISTS idx_access_sessions_token ON access_sessions(session_token);
CREATE INDEX IF NOT EXISTS idx_access_sessions_expires ON access_sessions(expires_at);

-- Comments
COMMENT ON TABLE access_codes IS 'Stores access codes generated for Shopify purchases';
COMMENT ON TABLE access_sessions IS 'Tracks active user sessions after code redemption';
COMMENT ON COLUMN access_codes.code IS 'Format: CEO-XXXX-XXXX-XXXX-XXXX';
COMMENT ON COLUMN access_codes.shopify_order_id IS 'Used for idempotency - prevents duplicate codes per order';
