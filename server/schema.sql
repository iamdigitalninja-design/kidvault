-- KidVault Database Schema
-- Run this in Supabase SQL Editor (Dashboard → SQL → New Query)

-- Table: videos
CREATE TABLE IF NOT EXISTS videos (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  youtube_id      TEXT        UNIQUE NOT NULL,
  title           TEXT        NOT NULL,
  channel_name    TEXT        NOT NULL,
  channel_id      TEXT        NOT NULL,
  channel_country TEXT,
  thumbnail_url   TEXT        NOT NULL,
  custom_thumb    TEXT,
  custom_title    TEXT,
  duration        INTEGER     NOT NULL DEFAULT 0,
  view_count      BIGINT      DEFAULT 0,
  category        TEXT        DEFAULT 'general',
  status          TEXT        NOT NULL DEFAULT 'pending',
  is_educational  BOOLEAN     DEFAULT false,
  is_featured     BOOLEAN     DEFAULT false,
  is_reward       BOOLEAN     DEFAULT false,
  is_short        BOOLEAN     DEFAULT false,
  source          TEXT        DEFAULT 'manual',
  added_at        TIMESTAMPTZ DEFAULT now(),
  blocked_at      TIMESTAMPTZ,
  watch_count     INTEGER     DEFAULT 0,
  last_watched    TIMESTAMPTZ
);

-- Table: channels
CREATE TABLE IF NOT EXISTS channels (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_id      TEXT        UNIQUE NOT NULL,
  name            TEXT        NOT NULL,
  country         TEXT,
  subscriber_count BIGINT     DEFAULT 0,
  status          TEXT        NOT NULL DEFAULT 'pending',
  auto_approve    BOOLEAN     DEFAULT false,
  added_at        TIMESTAMPTZ DEFAULT now()
);

-- Table: watch_history
CREATE TABLE IF NOT EXISTS watch_history (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id        UUID        REFERENCES videos(id),
  youtube_id      TEXT        NOT NULL,
  started_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  ended_at        TIMESTAMPTZ,
  duration_watched INTEGER    DEFAULT 0,
  completed       BOOLEAN     DEFAULT false
);

-- Table: search_queries
CREATE TABLE IF NOT EXISTS search_queries (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  query_text      TEXT        NOT NULL,
  searched_at     TIMESTAMPTZ DEFAULT now(),
  results_approved INTEGER    DEFAULT 0,
  results_pending  INTEGER    DEFAULT 0,
  source          TEXT        DEFAULT 'typed'
);

-- Table: settings
CREATE TABLE IF NOT EXISTS settings (
  key             TEXT        PRIMARY KEY,
  value           JSONB       NOT NULL,
  updated_at      TIMESTAMPTZ DEFAULT now()
);

-- Table: daily_suggestions
CREATE TABLE IF NOT EXISTS daily_suggestions (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  youtube_id      TEXT        NOT NULL,
  title           TEXT        NOT NULL,
  channel_name    TEXT        NOT NULL,
  channel_country TEXT,
  thumbnail_url   TEXT,
  relevance_score FLOAT       DEFAULT 0,
  suggested_at    TIMESTAMPTZ DEFAULT now(),
  status          TEXT        DEFAULT 'pending'
);

-- Seed default settings
INSERT INTO settings (key, value) VALUES
  ('parent_pin', '"1234"'),
  ('country_whitelist', '["IN", "US", "GB", "AU"]'),
  ('keyword_blacklist', '["elsagate", "scary", "horror", "prank", "mukbang"]'),
  ('daily_time_budget', '120'),
  ('schedule_windows', '[{"start": "10:00", "end": "12:00"}, {"start": "16:00", "end": "17:30"}]'),
  ('dimming_start_min', '30'),
  ('grayscale_start_min', '60'),
  ('break_interval_min', '20'),
  ('current_mood', '"normal"'),
  ('now_playing', 'null'),
  ('repeat_limit', '3')
ON CONFLICT (key) DO NOTHING;

-- Seed test videos for development
INSERT INTO videos (youtube_id, title, channel_name, channel_id, thumbnail_url, duration, view_count, category, status, is_short) VALUES
  ('dQw4w9WgXcQ', 'Baby Shark Dance', 'Pinkfong', 'UC-_8dJGKq5MU4d4qYnEi8w', 'https://img.youtube.com/vi/dQw4w9WgXcQ/maxresdefault.jpg', 136, 14000000000, 'nursery', 'approved', false),
  ('XqZsoesa55w', 'Wheels On The Bus', 'CoComelon', 'UCbCmjCuTUZos6Inko4u57UQ', 'https://img.youtube.com/vi/XqZsoesa55w/maxresdefault.jpg', 210, 5000000000, 'nursery', 'approved', false),
  ('eCJn88QDKAY', 'Phonics Song', 'Kids TV', 'UCzsoJyP6N3SshRn9eGvXG_g', 'https://img.youtube.com/vi/eCJn88QDKAY/maxresdefault.jpg', 180, 800000000, 'alphabet', 'approved', true),
  ('TBQ_2u9Z4GI', 'Learn Colors', 'Little Baby Bum', 'UCMZkOnN2QdtGlMluhfJt8Dw', 'https://img.youtube.com/vi/TBQ_2u9Z4GI/maxresdefault.jpg', 45, 300000000, 'colors', 'approved', true),
  ('pendingVid01', 'Pending Video', 'SomeChannel', 'UCtest123', 'https://img.youtube.com/vi/pendingVid01/maxresdefault.jpg', 300, 100000, 'general', 'pending', false),
  ('blockedVid01', 'Blocked Video', 'BadChannel', 'UCbad123', 'https://img.youtube.com/vi/blockedVid01/maxresdefault.jpg', 600, 50000, 'general', 'blocked', false)
ON CONFLICT (youtube_id) DO NOTHING;
