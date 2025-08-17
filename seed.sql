-- seed.sql
-- Database schema and seed data for subscription cancellation flow
-- Does not include production-level optimizations or advanced RLS policies

-- Enable Row Level Security

-- Create users table
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create subscriptions table
CREATE TABLE IF NOT EXISTS subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  monthly_price INTEGER NOT NULL, -- Price in USD cents
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'pending_cancellation', 'cancelled')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create user_variants table for persistent A/B testing
CREATE TABLE IF NOT EXISTS user_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE UNIQUE,
  downsell_variant TEXT NOT NULL CHECK (downsell_variant IN ('A', 'B')),
  assigned_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create cancellations table
CREATE TABLE IF NOT EXISTS cancellations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  subscription_id UUID REFERENCES subscriptions(id) ON DELETE CASCADE,
  downsell_variant TEXT NOT NULL CHECK (downsell_variant IN ('A', 'B')),
  reason TEXT,
  accepted_downsell BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Core flow data
  flow_type TEXT CHECK (flow_type IN ('jobFound', 'stillLooking')),
  completed_at TIMESTAMP WITH TIME ZONE,
  
  -- Usage data (collected in both flows)
  roles_applied_count TEXT CHECK (roles_applied_count IN ('0', '1 - 5', '6 - 20', '20+')),
  companies_emailed_count TEXT CHECK (companies_emailed_count IN ('0', '1 - 5', '6 - 20', '20+')),
  companies_interviewed_count TEXT CHECK (companies_interviewed_count IN ('0', '1 - 2', '3 - 5', '5+')),
  
  -- Text feedback (Job Found: improvement suggestions, Still Looking: cancellation description)
  feedback TEXT,
  
  -- Job Found specific fields
  via_migrate_mate BOOLEAN,
  company_provides_lawyer BOOLEAN,
  visa_type TEXT
);

-- Enable Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE cancellations ENABLE ROW LEVEL SECURITY;

-- Basic RLS policies (enhanced for mock data without authentication)
CREATE POLICY "Allow mock access to users" ON users
  FOR SELECT USING (true);

CREATE POLICY "Allow mock access to subscriptions" ON subscriptions
  FOR SELECT USING (true);

CREATE POLICY "Allow mock updates to subscriptions" ON subscriptions
  FOR UPDATE USING (true);

CREATE POLICY "Allow mock access to user_variants" ON user_variants
  FOR SELECT USING (true);

CREATE POLICY "Allow mock inserts to user_variants" ON user_variants
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow mock inserts to cancellations" ON cancellations
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow mock access to cancellations" ON cancellations
  FOR SELECT USING (true);

-- Seed data
INSERT INTO users (id, email) VALUES
  ('550e8400-e29b-41d4-a716-446655440001', 'user1@example.com'),
  ('550e8400-e29b-41d4-a716-446655440002', 'user2@example.com'),
  ('550e8400-e29b-41d4-a716-446655440003', 'user3@example.com')
ON CONFLICT (email) DO NOTHING;

-- Seed subscriptions with $25 and $29 plans
INSERT INTO subscriptions (user_id, monthly_price, status) VALUES
  ('550e8400-e29b-41d4-a716-446655440001', 2500, 'active'), -- $25.00
  ('550e8400-e29b-41d4-a716-446655440002', 2900, 'active'), -- $29.00
  ('550e8400-e29b-41d4-a716-446655440003', 2500, 'active')  -- $25.00
ON CONFLICT DO NOTHING; 