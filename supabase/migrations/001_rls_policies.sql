-- ============================================================
-- RLS Policies — run this in Supabase SQL Editor
-- ============================================================

-- ── businesses ──────────────────────────────────────────────
ALTER TABLE businesses ENABLE ROW LEVEL SECURITY;

-- A user can see a business only if they have an access row for it
CREATE POLICY "users can view their businesses"
  ON businesses FOR SELECT
  USING (
    id IN (
      SELECT business_id FROM user_business_access
      WHERE user_id = auth.uid()
    )
  );

-- Any signed-in user can create a new business (first-time onboarding)
CREATE POLICY "authenticated users can create businesses"
  ON businesses FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- Only owners can update their business details
CREATE POLICY "owners can update their businesses"
  ON businesses FOR UPDATE
  USING (
    id IN (
      SELECT business_id FROM user_business_access
      WHERE user_id = auth.uid() AND role = 'owner'
    )
  );


-- ── locations ───────────────────────────────────────────────
ALTER TABLE locations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users can view their locations"
  ON locations FOR SELECT
  USING (
    business_id IN (
      SELECT business_id FROM user_business_access
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "users can insert locations for their businesses"
  ON locations FOR INSERT
  WITH CHECK (
    business_id IN (
      SELECT business_id FROM user_business_access
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "owners and managers can update locations"
  ON locations FOR UPDATE
  USING (
    business_id IN (
      SELECT business_id FROM user_business_access
      WHERE user_id = auth.uid() AND role IN ('owner', 'manager')
    )
  );


-- ── user_business_access ────────────────────────────────────
ALTER TABLE user_business_access ENABLE ROW LEVEL SECURITY;

-- Users can see their own access rows
CREATE POLICY "users can view their own access"
  ON user_business_access FOR SELECT
  USING (user_id = auth.uid());

-- Users can only insert an access row for themselves
-- (this is what onboarding uses to register the new owner)
CREATE POLICY "users can insert their own access"
  ON user_business_access FOR INSERT
  WITH CHECK (user_id = auth.uid());

-- Only owners can update access records for their business
CREATE POLICY "owners can manage business access"
  ON user_business_access FOR UPDATE
  USING (
    business_id IN (
      SELECT business_id FROM user_business_access
      WHERE user_id = auth.uid() AND role = 'owner'
    )
  );
