# KidVault — AI Coding Assistant Instructions

> **Read this entire file before generating ANY code for this project.**
> This document is the single source of truth for architecture, conventions, and behavior.

---

## 1. Project Identity

**KidVault** is a private, parent-controlled YouTube wrapper app for a 3-year-old child. It replicates YouTube's mobile interface but only shows parent-approved videos. It is NOT published on any app store — it is sideloaded on the child's personal device.

**The child must believe this IS YouTube.** The app name, icon, color scheme, and UX all mimic YouTube's mobile app exactly. This is the #1 design constraint.

### Stakeholders
- **Child (3 years old):** Uses the app. Cannot read. Navigates by thumbnails, colors, and voice. Must never see unapproved content.
- **Parent:** Controls everything via Telegram bot. Spends 10–15 min/day managing content. Has zero app development experience — built this with AI coding assistants.

### Non-Negotiable Rules
1. **Zero unapproved videos reach the child.** Every video displayed must have `status = 'approved'` in the database.
2. **The app must look like YouTube.** White background, `#FF0000` red accent, dark status bar, YouTube-style video cards.
3. **All parent controls go through Telegram.** No web dashboard, no in-app admin panel (except PIN-protected settings).
4. **Fail safe, not fail open.** If the backend is unreachable, show cached content. Never fall back to live YouTube results.

---

## 2. Tech Stack — Do NOT Deviate

| Layer | Technology | Version |
|-------|-----------|---------|
| Mobile Framework | React Native + Expo | SDK 52+ |
| Routing | expo-router (file-based) | v4+ |
| Styling | NativeWind (Tailwind CSS for RN) | v4+ |
| State Management | Zustand | v4+ |
| Video Player | react-native-youtube-iframe | v2.3+ |
| HTTP Client | Axios | v1.6+ |
| Image Loading | expo-image | Latest |
| Voice Input | expo-speech-recognition | v3+ |
| Offline Storage | @react-native-async-storage/async-storage | Latest |
| Animations | lottie-react-native | Latest |
| Backend Runtime | Node.js | v20 LTS |
| Backend Framework | Express.js | v4.18+ |
| Database | Supabase (PostgreSQL) | Latest |
| DB Client | @supabase/supabase-js | v2+ |
| YouTube API | googleapis | v130+ |
| Telegram Bot | grammy | v1.20+ |
| Cron Jobs | node-cron | v3+ |
| Hosting (Backend) | Railway | Free tier |
| Hosting (DB) | Supabase Cloud | Free tier |

### Technology Rules
- **NEVER** introduce a technology not listed above without explicit user approval.
- **NEVER** use Redux, MobX, or any state management other than Zustand.
- **NEVER** use styled-components, Emotion, or StyleSheet.create — use NativeWind/Tailwind only.
- **NEVER** use Flutter, Dart, Swift, Kotlin, or any non-JavaScript language.
- **NEVER** use raw SQL — always use Supabase JS client methods.
- **NEVER** use Firebase, AWS, or Azure — Supabase is the only backend service.
- **ALWAYS** prefer Expo-compatible packages. If a package requires `npx expo prebuild` or native linking, flag it and suggest an Expo-compatible alternative.
- **NOTE:** `expo-speech-recognition` requires a **development build** (`npx expo prebuild`). It does NOT work in Expo Go. Plan to switch from Expo Go to a dev build when adding voice input.

---

## 3. Project Structure

```
KidVault/
├── app/                          # Expo Router screens
│   ├── (tabs)/                   # Bottom tab navigator
│   │   ├── _layout.js            # Tab bar config (YouTube-style)
│   │   ├── index.js              # Home feed
│   │   ├── search.js             # Search screen
│   │   ├── shorts.js             # Shorts vertical feed
│   │   └── profile.js            # Parent settings (PIN-gated)
│   ├── player/
│   │   └── [id].js               # Video player screen
│   └── _layout.js                # Root layout
│
├── components/                   # Reusable UI components
│   ├── VideoCard.js              # Feed video card (thumbnail + meta)
│   ├── ShortCard.js              # Vertical short video card
│   ├── EyeCareOverlay.js         # Dimming + grayscale overlay
│   ├── BreakReminder.js          # 20-min break animation
│   ├── PinGate.js                # 4-digit PIN modal
│   ├── VoiceSearchButton.js      # Mic button for toddler search
│   ├── MoodIndicator.js          # Calm/Learn/Fun mode icon
│   ├── BudgetExhausted.js        # "See you tomorrow" lock screen
│   └── ScheduleLock.js           # "Come back at [time]" screen
│
├── stores/                       # Zustand state stores
│   ├── feedStore.js              # Feed state, current videos, refresh
│   ├── timerStore.js             # Session timer, eye-care state
│   ├── playerStore.js            # Current video, playback state
│   └── appStore.js               # App-wide state (mood, pause, etc.)
│
├── services/                     # API + external service calls
│   ├── api.js                    # Axios instance + all API calls
│   ├── cache.js                  # Offline cache manager
│   └── config.js                 # Environment variables, constants
│
├── utils/                        # Pure utility functions
│   ├── timeFormat.js             # "2 hours ago", "3.4K views"
│   └── shuffle.js                # Weighted shuffle algorithm
│
├── assets/                       # Static assets
│   ├── icon.png                  # App icon (YouTube red play button)
│   ├── splash.png                # Splash screen (YouTube style)
│   └── owl.json                  # Lottie animation for eye-care
│
├── app.json                      # Expo config
├── tailwind.config.js            # NativeWind/Tailwind config
├── babel.config.js               # Babel config (NativeWind preset)
├── package.json
└── .gitignore

server/                           # Backend — SEPARATE directory, separate repo
├── index.js                      # Express server entry point
├── routes/
│   ├── feed.js                   # GET /feed
│   ├── search.js                 # GET /search?q=
│   ├── video.js                  # GET /video/:id, POST /watch
│   ├── settings.js               # GET/PUT /settings
│   └── remote.js                 # POST /remote/play, /remote/pause
├── bot/
│   ├── index.js                  # Grammy bot setup + webhook
│   ├── commands.js               # All /command handlers
│   └── callbacks.js              # Inline button callback handlers
├── jobs/
│   ├── discovery.js              # Daily video discovery cron
│   ├── healthcheck.js            # Daily video availability check
│   └── analytics.js              # Weekly interest map generation
├── services/
│   ├── youtube.js                # YouTube Data API wrapper
│   ├── supabase.js               # Supabase client instance
│   └── scoring.js                # Video relevance scoring engine
├── .env                          # API keys (NEVER committed)
├── .env.example                  # Template for .env
├── package.json
├── railway.json                  # Railway deployment config
└── .gitignore
```

### Structure Rules
- **One component per file.** No multi-component files.
- **No `index.js` barrel exports** in component folders. Import directly: `import VideoCard from '../components/VideoCard'`.
- **Server code lives in a SEPARATE directory** (`server/`), not inside the React Native project. It has its own `package.json` and `node_modules`.
- **Never put API keys in the React Native app.** All keys live in `server/.env`. The app only knows the server URL.

---

## 4. Database Schema (Supabase)

### Table: `videos`
```sql
id              UUID        PRIMARY KEY DEFAULT gen_random_uuid()
youtube_id      TEXT        UNIQUE NOT NULL      -- YouTube video ID (e.g., "dQw4w9WgXcQ")
title           TEXT        NOT NULL
channel_name    TEXT        NOT NULL
channel_id      TEXT        NOT NULL
channel_country TEXT                              -- ISO country code or NULL
thumbnail_url   TEXT        NOT NULL              -- YouTube default thumbnail
custom_thumb    TEXT                              -- Parent's custom thumbnail URL (nullable)
custom_title    TEXT                              -- Parent's custom title (nullable)
duration        INTEGER     NOT NULL DEFAULT 0    -- Duration in seconds
view_count      BIGINT      DEFAULT 0
category        TEXT        DEFAULT 'general'     -- e.g., 'nursery', 'animals', 'alphabet'
status          TEXT        NOT NULL DEFAULT 'pending'  -- 'approved', 'pending', 'blocked'
is_educational  BOOLEAN     DEFAULT false
is_featured     BOOLEAN     DEFAULT false
is_reward       BOOLEAN     DEFAULT false
is_short        BOOLEAN     DEFAULT false         -- Under 60 seconds
source          TEXT        DEFAULT 'manual'      -- 'manual', 'discovery', 'search', 'channel_import'
added_at        TIMESTAMPTZ DEFAULT now()
blocked_at      TIMESTAMPTZ                       -- When it was blocked (nullable)
watch_count     INTEGER     DEFAULT 0             -- Total times watched by child
last_watched    TIMESTAMPTZ                       -- Last time child watched this
```

### Table: `channels`
```sql
id              UUID        PRIMARY KEY DEFAULT gen_random_uuid()
channel_id      TEXT        UNIQUE NOT NULL       -- YouTube channel ID
name            TEXT        NOT NULL
country         TEXT                              -- ISO country code
subscriber_count BIGINT     DEFAULT 0
status          TEXT        NOT NULL DEFAULT 'pending'  -- 'approved', 'blocked', 'pending'
auto_approve    BOOLEAN     DEFAULT false         -- Auto-approve all future videos
added_at        TIMESTAMPTZ DEFAULT now()
```

### Table: `watch_history`
```sql
id              UUID        PRIMARY KEY DEFAULT gen_random_uuid()
video_id        UUID        REFERENCES videos(id)
youtube_id      TEXT        NOT NULL
started_at      TIMESTAMPTZ NOT NULL DEFAULT now()
ended_at        TIMESTAMPTZ
duration_watched INTEGER    DEFAULT 0             -- Seconds actually watched
completed       BOOLEAN     DEFAULT false         -- Watched >80%
```

### Table: `search_queries`
```sql
id              UUID        PRIMARY KEY DEFAULT gen_random_uuid()
query_text      TEXT        NOT NULL
searched_at     TIMESTAMPTZ DEFAULT now()
results_approved INTEGER    DEFAULT 0             -- How many approved results shown
results_pending  INTEGER    DEFAULT 0             -- How many sent to pending
source          TEXT        DEFAULT 'typed'       -- 'typed' or 'voice'
```

### Table: `settings`
```sql
key             TEXT        PRIMARY KEY
value           JSONB       NOT NULL
updated_at      TIMESTAMPTZ DEFAULT now()
```

Default settings rows:
```json
{ "key": "parent_pin",          "value": "1234" }
{ "key": "country_whitelist",   "value": ["IN", "US", "GB", "AU"] }
{ "key": "keyword_blacklist",   "value": ["elsagate", "scary", "horror", "prank", "mukbang"] }
{ "key": "daily_time_budget",   "value": 120 }
{ "key": "schedule_windows",    "value": [{"start": "10:00", "end": "12:00"}, {"start": "16:00", "end": "17:30"}] }
{ "key": "dimming_start_min",   "value": 30 }
{ "key": "grayscale_start_min", "value": 60 }
{ "key": "break_interval_min",  "value": 20 }
{ "key": "current_mood",        "value": "normal" }
{ "key": "now_playing",         "value": null }
{ "key": "repeat_limit",        "value": 3 }
```

### Table: `daily_suggestions`
```sql
id              UUID        PRIMARY KEY DEFAULT gen_random_uuid()
youtube_id      TEXT        NOT NULL
title           TEXT        NOT NULL
channel_name    TEXT        NOT NULL
channel_country TEXT
thumbnail_url   TEXT
relevance_score FLOAT       DEFAULT 0
suggested_at    TIMESTAMPTZ DEFAULT now()
status          TEXT        DEFAULT 'pending'     -- 'pending', 'approved', 'blocked'
```

### Database Rules
- **Always use Supabase JS client**, never raw SQL in application code.
- **All queries from the app must filter `status = 'approved'`.** This is the foundational security rule.
- **Use RLS (Row Level Security)** is NOT needed since we authenticate via server API, not direct Supabase access from the app.
- **The app NEVER connects to Supabase directly.** All DB access goes through the Express server.

---

## 5. API Endpoints (Express Server)

### Feed
```
GET /feed
  Query: ?limit=20&offset=0&mood=normal
  Returns: Array of approved videos, weighted shuffle
  Weights: 40% unwatched, 30% similar-to-recent, 20% featured, 10% random
  Mood override: calm/learn/fun changes weights (see mood section)
  Response: { videos: [{ youtube_id, title, channel_name, thumbnail_url, custom_thumb, custom_title, duration, view_count, category, is_short }] }
```

### Search
```
GET /search?q=dinosaur
  1. Search approved videos (fuzzy match title, channel_name, category)
  2. Call YouTube Data API with country filter
  3. Return approved matches to child
  4. Add unapproved results to pending + notify Telegram
  Response: { results: [...], pending_count: 5 }
```

### Video
```
GET /video/:youtube_id
  Returns: Full video details including custom_thumb/custom_title if set

POST /watch
  Body: { youtube_id, duration_watched, completed }
  Logs to watch_history. Checks repeat limit. Updates video watch_count.
```

### Settings
```
GET /settings
  Returns: All settings as key-value object

PUT /settings/:key
  Body: { value: ... }
  PIN required in header: x-parent-pin
```

### Remote Control
```
GET /remote/status
  Returns: { now_playing, current_mood }
  App polls this every 5 seconds.
```

### Health
```
GET /health
  Returns: { status: 'ok', uptime: ..., videos_approved: ..., videos_pending: ... }
```

### API Rules
- **All endpoints return JSON.**
- **No authentication for read endpoints** (the app is the only client, running on a local device).
- **Write endpoints that change settings require `x-parent-pin` header.**
- **Always return HTTP 200 for success, 400 for bad input, 500 for server errors.**
- **Include CORS headers** for development (Expo Go needs them).
- **Rate limit:** No rate limiting needed (single user).

---

## 6. Telegram Bot Commands

### Core Commands
| Command | Handler | Action |
|---------|---------|--------|
| `/add <URL>` | Fetch metadata via YouTube API → add to videos with status `approved` → confirm with thumbnail |
| `/add_channel <URL>` | Fetch channel info → add to channels with `auto_approve = true` → import latest 50 videos |
| `/block <URL or keyword>` | Block video/channel/keyword → immediate removal from feed |
| `/import_playlist <URL>` | Import all videos from a YouTube playlist → status `approved` |
| `/import_channel <URL> <count>` | Import latest N videos from a channel |
| `/search <query>` | Preview what child would see for this query |
| `/feed` | Show current top 10 feed videos with thumbnails |
| `/stats` | Today's watch time, videos watched, top categories |
| `/thumbnail` + photo with URL caption | Upload custom thumbnail for a video |
| `/rename <URL> <new title>` | Set custom title for a video |
| `/countries` | View/edit country whitelist |
| `/channels` | List approved/blocked channels |
| `/reset` | Reset screen time timer + grayscale |
| `/schedule` | View/edit allowed viewing hours |
| `/featured <URL>` | Toggle featured status |
| `/set_educational <URL>` | Tag video as educational |
| `/set_reward <URL>` | Tag video as reward content |
| `/calm` | Switch feed mood to calm |
| `/learn` | Switch feed mood to learn |
| `/fun` | Switch feed mood to fun/normal |
| `/play <URL>` | Remote play video on child's device |
| `/approve_all` | Bulk approve all pending suggestions |
| `/block_all` | Bulk block all pending suggestions |

### Bot Rules
- **Only respond to the parent's Telegram user ID.** Store the user ID in `.env` as `TELEGRAM_PARENT_ID`. Silently ignore all other users.
- **Every command that modifies data sends a confirmation message** with the action taken.
- **Use inline keyboards (buttons)** for approve/block on video suggestions. Callback data format: `approve:<youtube_id>` or `block:<youtube_id>`.
- **Send thumbnails as photos** (not URLs) so the parent can visually scan. Use `bot.api.sendPhoto()`.
- **Batch notifications:** Discovery engine sends videos in groups of 5 (one message with 5 photos + buttons), not 40 individual messages.

---

## 7. Feed Algorithm

### Weighted Shuffle (Normal Mode)
```javascript
// For each video in the approved pool, calculate weight:
function calculateWeight(video, recentHistory, mood) {
  let weight = 1.0;

  // Freshness: unwatched videos get boosted
  if (video.watch_count === 0) weight += 4.0;

  // Relevance: same category as recently watched
  const recentCategories = getRecentCategories(recentHistory);
  if (recentCategories.includes(video.category)) weight += 3.0;

  // Featured: parent-boosted content
  if (video.is_featured) weight += 2.0;

  // Staleness: reduce weight for heavily watched videos
  if (video.watch_count > 10) weight *= 0.5;

  // Repeat penalty: watched 3+ times today
  const todayCount = getTodayWatchCount(video.youtube_id, recentHistory);
  if (todayCount >= 3) weight *= 0.2;

  // Mood adjustments
  if (mood === 'calm' && ['nature', 'story', 'lullaby'].includes(video.category)) weight *= 3.0;
  if (mood === 'learn' && video.is_educational) weight *= 3.0;
  if (mood === 'calm' && ['action', 'fast-paced'].includes(video.category)) weight *= 0.1;

  return weight;
}
```

### Selection Process
1. Query all approved, non-short videos (or shorts for the Shorts tab).
2. Calculate weight for each video.
3. Weighted random selection without replacement for `limit` items.
4. Return in selection order (NOT sorted by weight — must feel random).

---

## 8. Discovery Engine

The discovery engine (`server/jobs/discovery.js`) is a daily cron job that automatically finds new videos the child might enjoy, sends them to the parent for approval via Telegram, and stores them in `daily_suggestions`.

### How It Works
```
Daily at 03:00 AM (configurable):
  1. Analyze watch_history → extract top 5 categories from last 7 days
  2. For each top category, build a search query:
     - Category name + age-appropriate keywords (e.g., "nursery rhymes for kids", "animals for toddlers")
     - Filter: country whitelist, keyword blacklist
  3. Call YouTube Data API search (1 search per category = 5 searches × 100 units = 500 units/day)
  4. For each result:
     a. Skip if youtube_id already exists in `videos` table (already known)
     b. Skip if channel is blocked
     c. Check channel country → skip if not in whitelist
     d. Calculate relevance_score
     e. Insert into `daily_suggestions` with status = 'pending'
  5. Send top 10 suggestions to parent via Telegram in batches of 5
     - Each batch: 5 thumbnail photos + inline approve/block buttons
  6. Log discovery run (queries used, results found, suggestions created)
```

### Relevance Scoring
```javascript
function calculateRelevance(video, childProfile) {
  let score = 0;

  // Category match: video matches child's most-watched categories
  if (childProfile.topCategories.includes(video.category)) score += 3.0;

  // Channel familiarity: child has watched other videos from this channel
  if (childProfile.watchedChannels.includes(video.channelId)) score += 2.0;

  // Duration sweet spot: 2–10 minutes preferred for toddlers
  if (video.duration >= 120 && video.duration <= 600) score += 1.5;
  if (video.duration > 1800) score -= 1.0; // Penalize 30+ min videos

  // View count: popular videos are more likely to be quality
  if (video.viewCount > 1000000) score += 1.0;
  if (video.viewCount > 10000000) score += 0.5;

  // Recency: prefer videos uploaded in the last 2 years
  const ageInDays = (Date.now() - new Date(video.publishedAt)) / (1000 * 60 * 60 * 24);
  if (ageInDays < 365) score += 1.0;
  if (ageInDays < 90) score += 0.5;

  return score;
}
```

### Child Profile (Built from Watch History)
```javascript
async function buildChildProfile() {
  // Last 7 days of watch history
  const history = await supabase
    .from('watch_history')
    .select('youtube_id, videos(category, channel_id)')
    .gte('started_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString());

  return {
    topCategories: getTopN(history, 'category', 5),   // e.g., ['nursery', 'animals', 'alphabet']
    watchedChannels: getUnique(history, 'channel_id'), // channels child already watches
    totalWatched: history.length,
  };
}
```

### Search Query Templates
```javascript
const DISCOVERY_QUERIES = {
  nursery: ['nursery rhymes for kids', 'baby songs english', 'toddler music'],
  animals: ['animals for kids', 'animal sounds for toddlers', 'cute animals babies'],
  alphabet: ['ABC songs for kids', 'learn letters toddler', 'phonics for children'],
  numbers: ['counting for kids', '123 songs toddler', 'learn numbers preschool'],
  colors: ['learn colors for kids', 'color songs toddler', 'rainbow colors children'],
  stories: ['bedtime stories for kids', 'fairy tales toddler', 'short stories children'],
  vehicles: ['trucks for kids', 'cars for toddlers', 'vehicles children'],
  nature: ['nature for kids', 'ocean animals children', 'garden for toddlers'],
  general: ['kids videos', 'toddler cartoons safe', 'preschool shows'],
};

// Pick 1 random query per category to vary discovery results each day
function getDiscoveryQuery(category) {
  const queries = DISCOVERY_QUERIES[category] || DISCOVERY_QUERIES.general;
  return queries[Math.floor(Math.random() * queries.length)];
}
```

### Quota Budget
- **5 searches/day** × 100 units = **500 units** (5% of daily 10,000 quota)
- **~50 video metadata fetches** × 1 unit = **50 units** (batch via `videos.list` with comma-separated IDs)
- **~10 channel checks** × 1 unit = **10 units** (most channels already cached)
- **Total: ~560 units/day** for discovery — well within budget

### Telegram Notification Format
```
📺 Daily Discovery (5 new suggestions)

[Photo 1: Thumbnail]
🎬 Video Title
📺 Channel Name · 2.4M views · 4:32
🏷️ Category: nursery · Score: 7.5
[✅ Approve] [❌ Block]

[Photo 2: Thumbnail]
...
```
Send in batches of 5 to avoid Telegram spam. If more than 10 suggestions, send only the top 10 by relevance score.

---

## 9. Eye-Care System

### Timer State Machine
```
APP_OPENED → NORMAL (0–30 min)
  → DIMMING_LIGHT (30–40 min): overlay opacity 0% → 15%
  → DIMMING_MODERATE (40–50 min): overlay opacity 15% → 35%, desaturation starts
  → DIMMING_HEAVY (50–60 min): overlay opacity 35% → 50%, heavy desaturation
  → GRAYSCALE (60+ min): full grayscale filter, owl animation, PIN required to reset
  → BUDGET_EXHAUSTED (daily total reached): lock screen, resets at midnight
  → OUTSIDE_SCHEDULE: lock screen, unlocks at next window

BREAK_REMINDER: triggers every 20 min, shows 10-second stretch animation
```

### Implementation Notes
- Use a **global overlay View** positioned absolutely over the entire app (`position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, pointerEvents: 'none'`).
- Dimming: `backgroundColor: 'rgba(0,0,0,${opacity})'`.
- Grayscale: Use `react-native-color-matrix-image-filters` or wrap the root View in a grayscale filter. If the package causes issues, use a simpler approach: overlay with `backgroundColor: 'rgba(128,128,128,0.7)'` + `mixBlendMode` (web) or reduce all image saturation.
- Timer persists across app background/foreground using `AppState` listener. Store session start time in Zustand + AsyncStorage.
- **If app is closed for 10+ minutes, reset dimming to 0.** But do NOT reset the daily budget counter.
- Daily budget counter resets at midnight (local time). Use a stored date comparison, not a timer.

---

## 10. Coding Conventions

### JavaScript / React Native
```javascript
// ✅ DO: Functional components with hooks
export default function VideoCard({ video, onPress }) {
  return (
    <Pressable onPress={() => onPress(video.youtube_id)} className="mb-4">
      {/* content */}
    </Pressable>
  );
}

// ❌ DON'T: Class components
// ❌ DON'T: Default exports of anonymous functions
// ❌ DON'T: StyleSheet.create (use NativeWind className)
```

### Naming
- **Files:** PascalCase for components (`VideoCard.js`), camelCase for everything else (`feedStore.js`).
- **Components:** PascalCase (`<VideoCard />`).
- **Functions/variables:** camelCase (`calculateWeight`, `videoList`).
- **Constants:** UPPER_SNAKE_CASE (`MAX_FEED_SIZE`, `API_BASE_URL`).
- **Database columns:** snake_case (`watch_count`, `youtube_id`).
- **API routes:** kebab-case if multi-word, but prefer single words (`/feed`, `/search`, `/settings`).

### Error Handling
```javascript
// ✅ Every API call wrapped in try-catch
try {
  const { data } = await api.get('/feed');
  setVideos(data.videos);
} catch (error) {
  console.error('Feed fetch failed:', error.message);
  // Fall back to cached data — NEVER show empty screen
  const cached = await cache.get('feed');
  if (cached) setVideos(cached);
}
```

### Zustand Store Pattern
```javascript
import { create } from 'zustand';

export const useFeedStore = create((set, get) => ({
  videos: [],
  loading: false,
  mood: 'normal',

  fetchFeed: async () => {
    set({ loading: true });
    try {
      const { data } = await api.get('/feed', { params: { mood: get().mood } });
      set({ videos: data.videos, loading: false });
    } catch (e) {
      set({ loading: false });
    }
  },

  setMood: (mood) => set({ mood }),
}));
```

### Express Route Pattern
```javascript
// ✅ Async handler with error catching
router.get('/feed', async (req, res) => {
  try {
    const { limit = 20, offset = 0, mood = 'normal' } = req.query;
    const videos = await getFeed({ limit: Number(limit), offset: Number(offset), mood });
    res.json({ videos });
  } catch (error) {
    console.error('Feed error:', error);
    res.status(500).json({ error: 'Failed to fetch feed' });
  }
});
```

### Comment Style
```javascript
// ✅ Brief, useful comments for non-obvious logic
// Weight drops 80% for videos watched 3+ times today (anti-repeat protection)
if (todayCount >= 3) weight *= 0.2;

// ❌ Don't: Obvious comments
// Set loading to true
set({ loading: true });
```

---

## 11. YouTube API Usage

### Quota Management
- **Daily quota: 10,000 units** per API key.
- **Search: 100 units/call.** Max 50 searches/day from discovery + child searches combined.
- **videos.list: 1 unit/call.** Use for metadata fetch.
- **channels.list: 1 unit/call.** Use for country verification.
- **Cache EVERYTHING.** Store YouTube API responses in Supabase. Re-fetch only if data is older than 7 days.
- **Rotate API keys** if quota is hit. Store multiple keys in `.env` as `YOUTUBE_API_KEY_1`, `YOUTUBE_API_KEY_2`, etc.

### Country Filtering Logic
```javascript
async function isChannelAllowed(channelId) {
  // 1. Check our database first (cached)
  const cached = await supabase.from('channels').select('country, status').eq('channel_id', channelId).single();
  if (cached.data?.status === 'blocked') return false;
  if (cached.data?.country) return COUNTRY_WHITELIST.includes(cached.data.country);

  // 2. Fetch from YouTube API
  const response = await youtube.channels.list({ part: 'snippet', id: channelId });
  const country = response.data.items?.[0]?.snippet?.country || null;

  // 3. Cache in database
  await supabase.from('channels').upsert({
    channel_id: channelId,
    name: response.data.items?.[0]?.snippet?.title,
    country,
    status: country && COUNTRY_WHITELIST.includes(country) ? 'pending' : 'blocked'
  });

  // 4. No country = goes to pending for manual review
  if (!country) return false;
  return COUNTRY_WHITELIST.includes(country);
}
```

### Video Playback
- Use `react-native-youtube-iframe` which wraps YouTube's IFrame Player API.
- **Player props to ALWAYS set:**
  ```jsx
  <YoutubePlayer
    videoId={videoId}
    height={width * 9 / 16}  // 16:9 aspect ratio
    play={isPlaying}
    onChangeState={onStateChange}
    webViewProps={{
      allowsInlineMediaPlayback: true,
      mediaPlaybackRequiresUserAction: false,
    }}
    initialPlayerParams={{
      controls: true,
      rel: false,           // Restricts end-screen suggestions to same channel only
      showClosedCaptions: false,
    }}
  />
  ```
- **IMPORTANT:** `modestbranding` was deprecated by YouTube in August 2023 and has NO effect. Do NOT include it.
- **CRITICAL — End-Screen Protection:** `rel: false` does NOT fully disable related videos. Since September 2018, it only restricts end-screen suggestions to the **same channel** — YouTube will still show clickable video thumbnails when a video ends. To prevent the child from tapping unapproved content:
  1. Always set `rel: false` (same-channel is safer than random YouTube).
  2. Listen for `ended` state in the `onChangeState` callback.
  3. When video ends, **immediately overlay the end screen** with a custom "Up Next" UI showing the next approved video, OR **auto-navigate back to the feed**.
  4. The overlay/navigation must trigger within 100ms of the `ended` event — before the child can tap YouTube's suggestions.
  ```javascript
  // End-screen protection handler
  const onStateChange = useCallback((state) => {
    if (state === 'ended') {
      // Immediately block YouTube's end screen
      setShowEndOverlay(true);
      // Navigate to next approved video or back to feed
      navigateToNextVideo();
    }
  }, []);
  ```

---

## 12. Offline & Caching Strategy

### Cache Layers
1. **Feed cache:** Store last fetched feed in AsyncStorage. Serve if server unreachable. TTL: 24 hours.
2. **Thumbnail cache:** `expo-image` handles this automatically with disk caching.
3. **Video metadata cache:** Store in AsyncStorage after first fetch. TTL: 7 days.
4. **Settings cache:** Store locally, sync with server on app open. Local settings work if server is down.

### Cache Implementation
```javascript
// services/cache.js
import AsyncStorage from '@react-native-async-storage/async-storage';

export const cache = {
  async get(key) {
    const raw = await AsyncStorage.getItem(`cache:${key}`);
    if (!raw) return null;
    const { data, expiry } = JSON.parse(raw);
    if (Date.now() > expiry) { await this.delete(key); return null; }
    return data;
  },

  async set(key, data, ttlMinutes = 1440) {
    await AsyncStorage.setItem(`cache:${key}`, JSON.stringify({
      data,
      expiry: Date.now() + ttlMinutes * 60 * 1000,
    }));
  },

  async delete(key) {
    await AsyncStorage.removeItem(`cache:${key}`);
  },
};
```

---

## 13. Critical UX Details

### Video Card (YouTube Clone)
```
┌─────────────────────────────┐
│                             │
│     16:9 Thumbnail          │  ← custom_thumb ?? thumbnail_url
│     (rounded corners 8px)   │
│                   ┌───────┐ │
│                   │ 3:42  │ │  ← duration bottom-right overlay
│                   └───────┘ │
├─────────────────────────────┤
│ ○ Title of Video (max 2     │  ← custom_title ?? title
│   lines, ellipsis)          │
│   Channel Name · 12K views  │  ← channel_name · formatted view_count
│   · 3 days ago              │  ← relative time from added_at
└─────────────────────────────┘
```

### Colors (YouTube Exact)
```javascript
export const COLORS = {
  background: '#FFFFFF',
  surface: '#FFFFFF',
  text: '#0F0F0F',
  textSecondary: '#606060',
  accent: '#FF0000',        // YouTube red
  tabActive: '#FF0000',
  tabInactive: '#606060',
  divider: '#E5E5E5',
  searchBar: '#F2F2F2',
  statusBar: '#FFFFFF',     // Light status bar
  playerBg: '#000000',
};
```

### Typography
- **Video title:** 14px, semibold, #0F0F0F, max 2 lines
- **Channel name:** 12px, regular, #606060
- **View count / time:** 12px, regular, #606060
- **Tab labels:** 10px, medium
- **Search placeholder:** 16px, regular, #909090

### Bottom Tab Bar
```
┌──────┬──────┬──────┬──────┐
│  🏠  │  ⚡  │  🔍  │  👤  │
│ Home │Shorts│Search│ You  │
└──────┴──────┴──────┴──────┘
```
- Active tab: red icon + red label
- Inactive tab: gray icon + gray label
- "You" tab is the parent settings (PIN-gated). Icon: generic profile circle.

---

## 14. Environment Variables

### App (`app.json` or `.env` via expo-constants)
```
API_BASE_URL=https://kidvault-server.up.railway.app
```
This is the ONLY config the app needs. Everything else comes from the server.

### Server (`.env`)
```
PORT=3000
SUPABASE_URL=https://xxxxx.supabase.co
SUPABASE_KEY=eyJhbGciOiJI...           # Service role key (NOT anon key)
YOUTUBE_API_KEY_1=AIzaSy...
YOUTUBE_API_KEY_2=AIzaSy...            # Backup key
TELEGRAM_BOT_TOKEN=123456:ABC-DEF...
TELEGRAM_PARENT_ID=987654321           # Your Telegram user ID
TELEGRAM_WEBHOOK_URL=https://kidvault-server.up.railway.app/bot/webhook
PARENT_PIN=1234                        # Default PIN, changeable via Telegram
```

### .gitignore (MUST include)
```
.env
node_modules/
.expo/
dist/
*.apk
*.ipa
```

---

## 15. Testing Checklist (Manual)

Before deploying to the child's device, verify:

- [ ] App opens and shows feed with video cards
- [ ] Tapping a video plays it in the YouTube player
- [ ] End-screen overlay covers YouTube's related video suggestions when video ends
- [ ] Search returns only approved videos
- [ ] Unapproved search results trigger Telegram notification
- [ ] Telegram /add successfully adds a video that appears in feed
- [ ] Telegram /block removes video from feed immediately
- [ ] Dimming starts at 30 minutes
- [ ] Grayscale activates at 60 minutes
- [ ] PIN gate blocks access to settings
- [ ] PIN reset restores full color
- [ ] /play starts a specific video on the device
- [ ] /calm, /learn, /fun change the feed content appropriately
- [ ] Voice search button works and transcribes speech
- [ ] App works with airplane mode (shows cached feed)
- [ ] App name shows as "YouTube" on home screen
- [ ] App icon is the red play button

---

## 16. Common AI Coding Pitfalls to Avoid

When generating code for this project, DO NOT:

1. **Don't use `react-native-webview` for the video player.** Use `react-native-youtube-iframe` which is purpose-built and handles all edge cases.
2. **Don't import from `react-native` what's available from Expo.** Use `expo-image` not `Image` from RN. Use `expo-router` not `@react-navigation`.
3. **Don't create a login/auth system.** There is ONE user (the child). No auth needed on the app. Server auth is just the PIN header for write operations.
4. **Don't add TypeScript unless explicitly asked.** This project uses plain JavaScript for simplicity. The developer is learning.
5. **Don't use `useEffect` for things Zustand handles.** Feed fetching, state sync = Zustand. Effects only for component lifecycle (focus, blur, timer).
6. **Don't over-engineer.** No GraphQL, no WebSockets (use polling), no Redis, no Docker. Keep it dead simple.
7. **Don't suggest publishing to app stores.** This app is sideloaded. No app review, no privacy policy, no store listing.
8. **Don't remove the YouTube-like styling.** Every UI decision should make the app look MORE like YouTube, not less. When in doubt, screenshot YouTube's mobile app and match it.
9. **Don't use `localhost` in the app.** Always use the Railway deployment URL. Even during development, test against the deployed server (Expo Go on phone can't reach localhost on your computer without extra config).
10. **Don't forget `rel: false` AND end-screen protection in the YouTube player.** `rel: false` alone only limits suggestions to the same channel (since Sept 2018) — it does NOT disable them. You MUST also implement an end-screen overlay that covers YouTube's suggestions the instant a video ends. See Section 11 for the full pattern.

---

## 17. Quick Reference: "How Do I...?"

| Task | Answer |
|------|--------|
| Add a new screen | Create a file in `app/` folder. expo-router auto-registers it. |
| Add a new API endpoint | Create handler in `server/routes/`, import in `server/index.js` |
| Add a new Telegram command | Add handler in `server/bot/commands.js` |
| Add a new cron job | Add schedule in `server/jobs/`, register in `server/index.js` |
| Change feed behavior | Edit `server/services/scoring.js` |
| Change discovery queries | Edit `DISCOVERY_QUERIES` in `server/jobs/discovery.js` |
| Change app colors | Edit `services/config.js` COLORS object |
| Change screen time limits | Update settings table in Supabase dashboard or via Telegram /schedule |
| Debug app crashes | Check Expo CLI terminal output for stack traces |
| Debug server errors | Check Railway logs dashboard |
| Update app on child's device | Android: rebuild APK, reinstall. iOS: push to TestFlight. |

---

*This file was last updated: February 2026. Project version: 2.0 (Vibe-Coded Edition).*
