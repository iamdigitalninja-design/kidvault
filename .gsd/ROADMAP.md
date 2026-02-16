# Roadmap: KidVault

## Overview

Build a private YouTube wrapper app for a 3-year-old, from zero to sideloaded on the child's device. The journey goes: scaffold both projects → set up the database → build the Express API → build the Telegram bot → build the React Native app (feed → player → search → tabs) → add eye-care/time management → add discovery engine → polish and deploy. Each phase ships a working, testable increment.

## Phases

**Phase Numbering:**

- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

- [x] **Phase 1: Foundation** - Scaffold Expo + Express projects, configure NativeWind, connect Supabase
- [ ] **Phase 2: Database & API** - Create Supabase tables, build all Express API endpoints
- [ ] **Phase 3: Telegram Bot** - Grammy bot with core commands (add/block/import/search/stats)
- [ ] **Phase 4: App Shell & Feed** - Tab navigator, home feed screen, VideoCard component, Zustand stores
- [ ] **Phase 5: Video Player** - YouTube player screen with end-screen protection, watch logging
- [ ] **Phase 6: Search & Shorts** - Search screen, Shorts tab, voice search button placeholder
- [ ] **Phase 7: Eye-Care & Time Management** - Dimming, grayscale, break reminders, budget/schedule locks
- [ ] **Phase 8: Telegram Bot Advanced** - Remaining commands (mood, remote play, bulk actions, thumbnails)
- [ ] **Phase 9: Discovery Engine** - Daily cron job, relevance scoring, Telegram notifications
- [ ] **Phase 10: Offline & Polish** - Caching layer, offline fallback, PIN gate, app identity (icon/name/splash)
- [ ] **Phase 11: Build & Deploy** - Railway deployment, APK build, sideload, full manual testing

## Phase Details

### Phase 1: Foundation

**Goal**: Both projects scaffolded and running — Expo app renders a hello screen with NativeWind styling, Express server responds to /health, Supabase client connects successfully
**Depends on**: Nothing (first phase)
**Requirements**: None directly — infrastructure setup
**Success Criteria** (what must be TRUE):
1. `npx expo start` launches the app in Expo Go showing a styled screen
2. Express server runs on PORT 3000 and `GET /health` returns `{ status: 'ok' }`
3. Supabase client can query the database without errors
4. NativeWind className styling works on a test component
**Plans**: 2 plans

Plans:
- [x] 01-01-PLAN.md — Scaffold Expo project with expo-router + NativeWind v4, create tab navigator shell and services config
- [x] 01-02-PLAN.md — Scaffold Express server with Supabase client, CORS, health endpoint, and route stubs

### Phase 2: Database & API

**Goal**: All 5 Supabase tables created with seed data, all API endpoints functional and returning correct responses
**Depends on**: Phase 1
**Requirements**: REQ-02 (feed algorithm), REQ-04 (search), REQ-11 (offline fallback data)
**Success Criteria** (what must be TRUE):
1. All 5 tables exist in Supabase (videos, channels, watch_history, search_queries, settings, daily_suggestions)
2. `GET /feed` returns approved videos with weighted shuffle
3. `GET /search?q=test` returns approved matches and creates pending entries
4. `POST /watch` logs to watch_history and updates video watch_count
5. `GET /settings` returns all settings, `PUT /settings/:key` requires PIN header
6. Settings seeded with all default values from PRD §4
**Plans**: 0 plans

Plans:
- [ ] TBD — created by /plan-phase.md

### Phase 3: Telegram Bot

**Goal**: Grammy bot running with core parent commands — parent can add/block videos, import channels/playlists, and see stats via Telegram
**Depends on**: Phase 2
**Requirements**: REQ-06 (Telegram bot)
**Success Criteria** (what must be TRUE):
1. Bot responds only to TELEGRAM_PARENT_ID, silently ignores all others
2. `/add <URL>` fetches YouTube metadata, adds video as approved, confirms with thumbnail
3. `/block <URL>` blocks video/channel, removes from feed
4. `/import_playlist <URL>` imports all videos from a playlist
5. `/import_channel <URL> <count>` imports latest N videos
6. `/feed` shows top 10 current feed videos with thumbnails
7. `/stats` shows today's watch time and top categories
**Plans**: 0 plans

Plans:
- [ ] TBD — created by /plan-phase.md

### Phase 4: App Shell & Feed

**Goal**: YouTube-clone app shell with bottom tabs and a working home feed showing approved video cards
**Depends on**: Phase 2
**Requirements**: REQ-01 (YouTube-clone UI), REQ-02 (feed), REQ-11 (offline)
**Success Criteria** (what must be TRUE):
1. Bottom tab bar matches YouTube layout (Home / Shorts / Search / You) with red active icons
2. Home feed fetches from `GET /feed` and displays VideoCard components
3. VideoCard matches YouTube design — 16:9 thumbnail, duration overlay, title (2 lines), channel, views, relative time
4. Pull-to-refresh works on the feed
5. Feed uses Zustand store (feedStore.js) for state management
6. Colors match YouTube exactly (#FFFFFF bg, #FF0000 accent, #0F0F0F text, #606060 secondary)
**Plans**: 0 plans

Plans:
- [ ] TBD — created by /plan-phase.md

### Phase 5: Video Player

**Goal**: Tapping a video card opens a player screen with YouTube iframe, end-screen protection blocks related video suggestions, watch time is logged
**Depends on**: Phase 4
**Requirements**: REQ-03 (player + end-screen protection)
**Success Criteria** (what must be TRUE):
1. Tapping a VideoCard navigates to `player/[id]` screen
2. react-native-youtube-iframe plays the video with `rel: false`
3. When video ends, custom overlay immediately covers YouTube's end-screen suggestions
4. Overlay shows "Up Next" with the next approved video OR navigates back to feed
5. `POST /watch` is called with youtube_id, duration_watched, completed
6. Video metadata displayed below player (title, channel, views)
**Plans**: 0 plans

Plans:
- [ ] TBD — created by /plan-phase.md

### Phase 6: Search & Shorts

**Goal**: Search screen returns approved videos with pending results sent to Telegram, Shorts tab shows vertical short video feed
**Depends on**: Phase 5
**Requirements**: REQ-04 (search), REQ-05 (shorts)
**Success Criteria** (what must be TRUE):
1. Search screen has a text input matching YouTube's search bar style
2. Search queries `GET /search?q=` and displays approved results
3. Unapproved results trigger Telegram notification to parent
4. Shorts tab displays short videos (is_short=true) in vertical card layout
5. Voice search button UI exists (placeholder — functional in later phase)
**Plans**: 0 plans

Plans:
- [ ] TBD — created by /plan-phase.md

### Phase 7: Eye-Care & Time Management

**Goal**: Progressive dimming, grayscale, break reminders, daily budget exhaustion, and schedule window enforcement all working
**Depends on**: Phase 5
**Requirements**: REQ-07 (eye-care), REQ-08 (budget/schedule)
**Success Criteria** (what must be TRUE):
1. Global overlay dims screen progressively (30–60 min timer state machine)
2. Grayscale filter activates at 60 minutes
3. Break reminder animation shows every 20 minutes
4. Budget exhaustion lock screen appears when daily limit reached, resets at midnight
5. Schedule lock screen blocks access outside allowed windows
6. Timer persists across app background/foreground via AppState
7. PIN reset restores full color and resets dimming (not daily budget)
**Plans**: 0 plans

Plans:
- [ ] TBD — created by /plan-phase.md

### Phase 8: Telegram Bot Advanced

**Goal**: All remaining Telegram commands working — mood switching, remote play, bulk approve/block, custom thumbnails, channel management
**Depends on**: Phase 3, Phase 5
**Requirements**: REQ-06 (full bot), REQ-13 (mood), REQ-14 (remote play)
**Success Criteria** (what must be TRUE):
1. `/calm`, `/learn`, `/fun` switch feed mood and app polls picks it up
2. `/play <URL>` sets now_playing and app auto-plays the video
3. `/approve_all` and `/block_all` bulk-process pending suggestions
4. `/thumbnail` with photo updates custom_thumb for a video
5. `/rename <URL> <title>` sets custom_title
6. `/channels`, `/countries`, `/schedule` management commands work
7. `/featured`, `/set_educational`, `/set_reward` toggle video flags
**Plans**: 0 plans

Plans:
- [ ] TBD — created by /plan-phase.md

### Phase 9: Discovery Engine

**Goal**: Daily cron job discovers new videos based on watch history, scores relevance, sends top suggestions to parent via Telegram for approval
**Depends on**: Phase 3, Phase 8
**Requirements**: REQ-10 (discovery)
**Success Criteria** (what must be TRUE):
1. Cron job runs daily at configured time
2. Analyzes last 7 days of watch_history to build child profile
3. Searches YouTube API using category-specific query templates (~500 units/day)
4. Filters by country whitelist, keyword blacklist, blocked channels
5. Calculates relevance score and inserts into daily_suggestions
6. Sends top 10 suggestions to parent via Telegram in batches of 5 with approve/block buttons
7. Inline keyboard callbacks correctly approve/block suggestions
**Plans**: 0 plans

Plans:
- [ ] TBD — created by /plan-phase.md

### Phase 10: Offline & Polish

**Goal**: App works offline with cached data, PIN gate protects settings, app identity matches YouTube (icon, name, splash)
**Depends on**: Phase 6, Phase 7
**Requirements**: REQ-09 (PIN gate), REQ-11 (offline), REQ-12 (voice search)
**Success Criteria** (what must be TRUE):
1. Cache service stores feed, video metadata, settings in AsyncStorage with TTL
2. App shows cached feed when backend unreachable (airplane mode test)
3. PIN gate modal blocks access to parent settings (You tab)
4. App icon is YouTube red play button, app name shows as "YouTube" on home screen
5. Splash screen matches YouTube style
6. Voice search button functional with expo-speech-recognition (dev build required)
**Plans**: 0 plans

Plans:
- [ ] TBD — created by /plan-phase.md

### Phase 11: Build & Deploy

**Goal**: Backend deployed to Railway, APK built and sideloaded on child's device, full manual testing checklist passed
**Depends on**: All previous phases
**Requirements**: All REQs validated
**Success Criteria** (what must be TRUE):
1. Express server deployed to Railway and responding at production URL
2. Grammy bot connected via webhook at Railway URL
3. Android APK built with `eas build` or `expo prebuild` + Android Studio
4. APK installed on child's device
5. Full testing checklist (PRD §15) passes — all 17 items checked
6. Parent can manage content via Telegram, child sees only approved videos
**Plans**: 0 plans

Plans:
- [ ] TBD — created by /plan-phase.md
