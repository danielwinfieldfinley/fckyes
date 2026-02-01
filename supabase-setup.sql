-- Run this in your Supabase SQL Editor

-- Users profile table (extends Supabase auth)
CREATE TABLE profiles (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  display_name TEXT NOT NULL,
  face_photo_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Conversations table
CREATE TABLE conversations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) NOT NULL,
  messages JSONB DEFAULT '[]'::jsonb,
  summary TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Synthesis documents (shareable outputs)
CREATE TABLE synthesis_documents (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) NOT NULL,
  conversation_id UUID REFERENCES conversations(id),
  content TEXT NOT NULL,
  is_shared BOOLEAN DEFAULT FALSE,
  share_token TEXT UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Agreements (signed by multiple parties)
CREATE TABLE agreements (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT,
  content TEXT NOT NULL,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'pending', 'signed', 'expired')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Agreement signatures
CREATE TABLE agreement_signatures (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  agreement_id UUID REFERENCES agreements(id) NOT NULL,
  user_id UUID REFERENCES profiles(id) NOT NULL,
  signed_at TIMESTAMPTZ,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'signed', 'declined')),
  UNIQUE(agreement_id, user_id)
);

-- Row Level Security (each user can only see their own data)
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE synthesis_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE agreements ENABLE ROW LEVEL SECURITY;
ALTER TABLE agreement_signatures ENABLE ROW LEVEL SECURITY;

-- Profiles: users can read/update their own
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Conversations: users can only access their own
CREATE POLICY "Users can view own conversations" ON conversations
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own conversations" ON conversations
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own conversations" ON conversations
  FOR UPDATE USING (auth.uid() = user_id);

-- Synthesis documents: users can see their own, or shared ones via token
CREATE POLICY "Users can view own synthesis docs" ON synthesis_documents
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can view shared synthesis docs" ON synthesis_documents
  FOR SELECT USING (is_shared = true);
CREATE POLICY "Users can insert own synthesis docs" ON synthesis_documents
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own synthesis docs" ON synthesis_documents
  FOR UPDATE USING (auth.uid() = user_id);

-- Agreements: users can see agreements they're party to
CREATE POLICY "Users can view own agreements" ON agreements
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM agreement_signatures
      WHERE agreement_signatures.agreement_id = agreements.id
      AND agreement_signatures.user_id = auth.uid()
    )
  );
CREATE POLICY "Users can insert agreements" ON agreements
  FOR INSERT WITH CHECK (true);
CREATE POLICY "Users can update own agreements" ON agreements
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM agreement_signatures
      WHERE agreement_signatures.agreement_id = agreements.id
      AND agreement_signatures.user_id = auth.uid()
    )
  );

-- Agreement signatures: users can see and update their own
CREATE POLICY "Users can view own signatures" ON agreement_signatures
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert signatures" ON agreement_signatures
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own signatures" ON agreement_signatures
  FOR UPDATE USING (auth.uid() = user_id);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, display_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'display_name', 'Anonymous'));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
