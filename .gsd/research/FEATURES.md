# Feature Landscape: KidVault PRD Coverage

**Domain:** Parent-controlled YouTube wrapper for toddlers
**Researched:** February 16, 2026

## PRD Feature Coverage Assessment

The PRD defines features across 4 systems: Mobile App, Express Server, Telegram Bot, and Automation (cron jobs). Below is a completeness audit.

## Table Stakes (Must-Have) — PRD Coverage

Features the app absolutely must have to function. Missing = product doesn't work.

| Feature | PRD Coverage | Section | Complete? | Notes |
| ------- | ------------ | ------- | --------- | ----- |
| Video feed (approved only) | Full specification | §5, §7 | ✅ YES | Weighted shuffle algorithm specified with code |
| Video playback (YouTube) | Full specification | §10 | ✅ YES | Player props, aspect ratio, controls all specified |
| Content approval workflow | Full specification | §6 | ✅ YES | `/add`, `/block`, approve/block buttons |
| Parent PIN gate | Full specification | §3 | ✅ YES | Component defined, PIN in settings table |
| Telegram bot control | Full specification | §6 | ✅ YES | 28 commands specified with handlers |
| Database schema | Full specification | §4 | ✅ YES | 5 tables with all columns, types, defaults |
| Offline fallback | Full specification | §11 | ✅ YES | Cache layers, TTLs, implementation code |
| YouTube-like appearance | Full specification | §12 | ✅ YES | Colors, typography, card layout, tab bar |
| Search (approved only) | Full specification | §5 | ✅ YES | Fuzzy match + YouTube API + pending flow |
| Schedule/time limits | Full specification | §8 | ✅ YES | Timer state machine, settings table |

**Table Stakes verdict: 10/10 fully specified ✅**

## Differentiators — PRD Coverage

Features that make KidVault special beyond "just a YouTube filter."

| Feature | PRD Coverage | Section | Complete? | Notes |
| ------- | ------------ | ------- | --------- | ----- |
| Eye-care system (dimming → grayscale) | Full specification | §8 | ✅ YES | State machine, timing, overlay implementation |
| Mood modes (calm/learn/fun) | Full specification | §7 | ✅ YES | Weight adjustments per mood |
| Voice search (toddler-friendly) | Specified but wrong library | §2, §3 | ⚠️ FIX | Library deprecated, needs swap to expo-speech-recognition |
| Remote play/pause | Full specification | §5, §6 | ✅ YES | `/play`, `/pause`, polling endpoint |
| Fake charging screen | Component defined | §3 | ⚠️ THIN | Component listed but no detailed behavior spec |
| Reward stars | Component defined | §3, §4 | ⚠️ THIN | Settings defined but earning/display logic not specified |
| Daily video discovery | Mentioned | §3 | ⚠️ THIN | Cron job listed in structure but algorithm not specified |
| Custom thumbnails/titles | Full specification | §4, §6 | ✅ YES | DB columns, Telegram commands, display priority |
| Channel auto-approve | Full specification | §4, §6 | ✅ YES | `auto_approve` flag, `/add_channel` command |
| Country filtering | Full specification | §10 | ✅ YES | Whitelist, YouTube API verification, code sample |
| Sleep/bedtime mode | Component defined | §3, §4 | ⚠️ THIN | `bedtime` setting exists, component listed, behavior not detailed |
| Break reminders | Specified | §8 | ✅ YES | 20-min interval, 10-second stretch animation |

**Differentiators verdict: 8/12 fully specified, 4 need more detail**

## Features That Need More Specification

### 1. Fake Charging Screen (`FakeChargingScreen.js`)
**What's specified:** Component exists, `/pause` activates it, `/unpause` deactivates it
**What's missing:**
- What does it look like? (Battery icon? Percentage? Animation?)
- Does it intercept back button/swipe?
- Does it show real battery percentage or fake one?
- How to prevent the child from dismissing it?

### 2. Reward Stars System (`StarCounter.js`)
**What's specified:** `reward_threshold: 5`, `stars_earned: 0`, `is_reward` flag on videos, `/stars` command
**What's missing:**
- How does the child earn stars? (Watch X educational videos? Complete a video?)
- What happens at threshold? (Unlock reward videos? Animation?)
- Does the counter reset? When?
- How is this displayed in the UI?

### 3. Daily Video Discovery (`discovery.js`)
**What's specified:** Cron job exists, suggestions table, relevance scoring
**What's missing:**
- What search queries does discovery use? (Based on watched categories? Random?)
- How many videos per day?
- How does `relevance_score` get calculated?
- Does it respect quota limits (50 searches/day shared)?

### 4. Sleep/Bedtime Mode (`SleepMode.js`)
**What's specified:** `bedtime: "20:30"` setting, `moon.json` Lottie animation, component defined
**What's missing:**
- Does it gradually transition or snap to bedtime mode?
- What does the screen show? (Lullaby? Moon animation? Both?)
- Does it play audio (lullaby)?
- Can parent override via Telegram?

### 5. Analytics/Interest Map (`analytics.js`)
**What's specified:** Weekly interest map generation cron job
**What's missing:**
- What data does it aggregate?
- Where is the output sent? (Telegram message? Stored in DB?)
- What format?

## Anti-Features (Correctly Excluded)

Features the PRD correctly says NOT to build:

| Anti-Feature | Why Correct |
| ------------ | ----------- |
| Login/auth system | Single user, no auth needed |
| Web dashboard | Telegram is the admin interface |
| App store publishing | Sideloaded only |
| WebSockets | Polling is simpler, sufficient for single user |
| GraphQL | REST is simpler, sufficient |
| TypeScript | Developer is learning, JS keeps it simpler |
| Docker | Railway handles deployment |

## Feature Dependencies

```
Foundation (Expo + Express + Supabase)
  └── Video Feed (needs DB + API)
       ├── Video Player (needs feed to select from)
       │    └── Watch History (needs player events)
       │         └── Feed Algorithm Weights (needs history data)
       ├── Search (needs approved videos + YouTube API)
       │    └── Voice Search (needs search working first)
       └── Telegram Bot (needs DB to modify)
            ├── Remote Control (needs player + bot)
            ├── Discovery Cron (needs bot for notifications)
            └── Custom Thumbnails (needs bot + DB)

Eye-Care System (independent overlay, can be built in parallel)
Reward Stars (needs watch history)
Sleep Mode (needs timer system)
Fake Charging Screen (needs bot remote control)
```

## Sources

- PRD sections 1-16 (copilot-instructions.md)
- YouTube Player Parameters docs for feature verification
