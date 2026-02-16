# Architecture Patterns: KidVault

**Domain:** Parent-controlled YouTube wrapper
**Researched:** February 16, 2026

## PRD Architecture Assessment

The PRD specifies a clean 3-tier architecture. This document verifies it's sound.

### Overall Architecture

```
┌─────────────────────┐     ┌──────────────────────┐     ┌─────────────────┐
│   React Native App  │────▶│   Express.js Server  │────▶│   Supabase DB   │
│   (Expo, sideloaded)│◀────│   (Railway)          │◀────│   (PostgreSQL)  │
└─────────────────────┘     └──────┬───────────────┘     └─────────────────┘
                                   │
                            ┌──────▼───────────────┐
                            │   Telegram Bot       │
                            │   (Grammy, webhook)  │◀──── Parent's Phone
                            └──────────────────────┘
                                   │
                            ┌──────▼───────────────┐
                            │   YouTube Data API   │
                            │   (googleapis)       │
                            └──────────────────────┘
```

### Component Boundaries

| Component | Responsibility | Communicates With |
| --------- | -------------- | ----------------- |
| React Native App | Display approved content, track watch time, offline cache | Express Server (HTTP polling) |
| Express Server | API gateway, business logic, content filtering | Supabase (DB queries), YouTube API (metadata), Telegram (notifications) |
| Telegram Bot | Parent commands, content curation UI | Express routes (same process), Supabase (DB writes) |
| Supabase | Data persistence, schema enforcement | Express Server only (no direct app access) |
| YouTube Data API | Video metadata, channel info, search | Express Server only |
| Cron Jobs | Automated discovery, health checks | Same Express process, Supabase, YouTube API |

### Architecture Verdict: ✅ SOUND

**Strengths:**
1. **No direct DB access from app** — All queries go through Express, enforcing the `status = 'approved'` filter server-side
2. **Single process server** — Express + Grammy + node-cron all run in one process, simplifying deployment on Railway
3. **Polling over WebSockets** — Correct for single-user, avoids connection management complexity
4. **Cache-first offline** — AsyncStorage cache with TTL is appropriate for the failure mode

**No structural issues found.**

## Data Flow Patterns

### Pattern 1: Content Approval Flow
```
Parent sends /add <URL> on Telegram
  → Grammy command handler
  → YouTube API: fetch video metadata (title, channel, thumbnail, duration)
  → Supabase: insert into videos table with status = 'approved'
  → Telegram: send confirmation with thumbnail photo
  → Next app feed refresh picks up the new video
```
**Status:** ✅ Fully specified in PRD

### Pattern 2: Child Search Safety Flow
```
Child taps search, types or speaks query
  → App sends GET /search?q=dinosaur
  → Server: search approved videos (fuzzy match)
  → Server: call YouTube Data API with country filter
  → Server: filter results against approved/blocked lists
  → Server: return approved matches to app
  → Server: add unapproved results to videos table with status = 'pending'
  → Server: notify parent via Telegram with inline approve/block buttons
  → App: display only approved results
```
**Status:** ✅ Fully specified in PRD

### Pattern 3: Remote Control Flow
```
Parent sends /pause on Telegram
  → Grammy handler → Supabase: set is_paused = true
  → App polls GET /remote/status every 5 seconds
  → App detects is_paused = true
  → App renders FakeChargingScreen overlay
  → Parent sends /unpause → sets is_paused = false
  → Next poll: app removes overlay
```
**Status:** ✅ Specified, but 5-second polling delay is acceptable for this use case

### Pattern 4: Eye-Care Timer Flow
```
App opens → timerStore starts session timer
  → 0-30 min: NORMAL (no overlay)
  → 30 min: DIMMING_LIGHT (overlay opacity 0→15%)
  → 40 min: DIMMING_MODERATE (15→35%, desaturation)
  → 50 min: DIMMING_HEAVY (35→50%, heavy desaturation)
  → 60 min: GRAYSCALE (full filter, owl animation, PIN to reset)
  
Background/foreground handling:
  → AppState listener stores background timestamp
  → On foreground: if gap > 10 min, reset dimming (NOT daily budget)
  → Daily budget counter persists via date comparison
```
**Status:** ✅ Fully specified in PRD Section 8

## Patterns to Follow

### Pattern: Server-Side Content Filtering
**What:** Every query that returns content to the app MUST include `status = 'approved'` filter
**Why:** This is the foundational security rule — the app never sees unapproved content
**Where:** Every Supabase query in feed, search, and video endpoints
```javascript
// ✅ Always filter
const { data } = await supabase
  .from('videos')
  .select('*')
  .eq('status', 'approved');

// ❌ Never return unfiltered
const { data } = await supabase
  .from('videos')
  .select('*'); // DANGEROUS
```

### Pattern: Fail-Safe Defaults
**What:** When anything fails, show cached/safe content, never show nothing or live YouTube
**Why:** A 3-year-old will keep tapping if the screen is empty
**Where:** Every API call in the app, every error handler

### Pattern: YouTube API Quota Conservation
**What:** Cache all YouTube API responses in Supabase, re-fetch only after 7 days
**Why:** 10,000 units/day quota, search costs 100 units
**Where:** Every YouTube API call in the server

## Anti-Patterns to Avoid

### Anti-Pattern 1: Direct Supabase Access from App
**What:** Importing `@supabase/supabase-js` in the React Native app
**Why bad:** Bypasses server-side `status = 'approved'` filtering, exposes service role key
**Instead:** All DB access through Express API endpoints

### Anti-Pattern 2: Storing Secrets in App Code
**What:** Putting YouTube API keys, Supabase keys, or bot tokens in `app.json` or app code
**Why bad:** Secrets extractable from APK
**Instead:** Only `API_BASE_URL` in app config. Everything else lives in `server/.env`

### Anti-Pattern 3: Trusting YouTube's Related Videos
**What:** Relying solely on `rel: false` to prevent unapproved content
**Why bad:** `rel: false` only limits related videos to the same channel since 2018 — doesn't disable them
**Instead:** Implement end-screen overlay or auto-navigate on video end

### Anti-Pattern 4: Using Expo Go for All Development
**What:** Expecting all features to work in Expo Go
**Why bad:** Voice input (`expo-speech-recognition`) requires native modules via config plugin
**Instead:** Use `npx expo prebuild` + development build for features requiring native modules

## Scalability Considerations

| Concern | At 1 user (current) | At 10 users | At 100 users |
| ------- | ------------------- | ----------- | ------------ |
| DB load | Negligible | Still fine on free tier | May need Supabase Pro |
| YouTube API quota | ~50-100 units/day | ~500-1000/day | Need multiple API keys |
| Railway resources | Free tier sufficient | May need paid plan | Definitely paid |
| Telegram bot | Single parent ID | Need multi-user support | Architectural change |
| Server memory | Minimal | Fine | Fine (stateless) |

**Note:** The PRD explicitly designs for 1 user. This is correct — don't over-engineer for scale that won't happen.

## Sources

- PRD Sections 3-11 (architecture, schema, API, caching)
- YouTube Player Parameters official docs (rel parameter behavior)
- expo-speech-recognition npm docs (native module requirement)
