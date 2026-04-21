-- 🚀 SUPABASE SCHEMA SETUP
-- Run this SQL in your Supabase dashboard to create all tables

-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Posts table (with embeddings)
CREATE TABLE IF NOT EXISTS posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  platform TEXT NOT NULL CHECK (platform IN ('twitter', 'linkedin', 'youtube')),
  source TEXT NOT NULL,
  content TEXT NOT NULL,
  url TEXT UNIQUE,
  posted_at TIMESTAMPTZ NOT NULL,
  embedding vector(384),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for vector similarity search (HNSW)
CREATE INDEX IF NOT EXISTS posts_embedding_idx ON posts USING hnsw (embedding vector_cosine_ops);

-- Index for time queries
CREATE INDEX IF NOT EXISTS posts_posted_at_idx ON posts(posted_at DESC);

-- Profiles table (tracked accounts)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  platform TEXT NOT NULL CHECK (platform IN ('twitter', 'linkedin', 'youtube')),
  handle TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(platform, handle)
);

-- Trends table (detected trends)
CREATE TABLE IF NOT EXISTS trends (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  summary TEXT,
  score FLOAT DEFAULT 0.5,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- RPC function for vector search (all time)
CREATE OR REPLACE FUNCTION match_posts(
  query_embedding vector(384),
  match_count INT DEFAULT 10
)
RETURNS TABLE (
  id UUID,
  platform TEXT,
  source TEXT,
  content TEXT,
  url TEXT,
  similarity FLOAT,
  posted_at TIMESTAMPTZ
) LANGUAGE sql STABLE AS $$
  SELECT
    posts.id,
    posts.platform,
    posts.source,
    posts.content,
    posts.url,
    1 - (posts.embedding <=> query_embedding) AS similarity,
    posts.posted_at
  FROM posts
  WHERE posts.embedding IS NOT NULL
  ORDER BY posts.embedding <=> query_embedding
  LIMIT match_count;
$$;

-- RPC function for time-filtered vector search (last N days)
CREATE OR REPLACE FUNCTION match_posts_recent(
  query_embedding vector(384),
  days_back INT DEFAULT 7,
  match_count INT DEFAULT 20
)
RETURNS TABLE (
  id UUID,
  platform TEXT,
  source TEXT,
  content TEXT,
  url TEXT,
  similarity FLOAT,
  posted_at TIMESTAMPTZ
) LANGUAGE sql STABLE AS $$
  SELECT
    posts.id,
    posts.platform,
    posts.source,
    posts.content,
    posts.url,
    1 - (posts.embedding <=> query_embedding) AS similarity,
    posts.posted_at
  FROM posts
  WHERE 
    posts.embedding IS NOT NULL
    AND posts.posted_at >= NOW() - (days_back || ' days')::INTERVAL
  ORDER BY posts.embedding <=> query_embedding
  LIMIT match_count;
$$;

-- Done! Now your Supabase is ready for:
-- 1. run_scraper.py will insert posts with embeddings
-- 2. trend_engine.py will insert trends
-- 3. Dashboard will query posts and trends
-- 4. RAG search will use match_posts_recent()
