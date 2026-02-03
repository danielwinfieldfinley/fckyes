-- Allow anyone to read shared synthesis documents (for share links)
-- Run this in Supabase SQL Editor

-- Allow anonymous access to shared documents
CREATE POLICY "Anyone can view shared synthesis docs" ON synthesis_documents
  FOR SELECT USING (is_shared = true);

-- Allow anonymous access to read display names (for shared doc attribution)
CREATE POLICY "Anyone can view display names" ON profiles
  FOR SELECT USING (true);
