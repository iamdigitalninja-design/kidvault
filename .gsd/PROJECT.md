# KidVault

## What This Is

A private, parent-controlled YouTube wrapper app for a 3-year-old child. It replicates YouTube's mobile interface pixel-for-pixel but only shows parent-approved videos. The child must believe this IS YouTube. Sideloaded on the child's personal device — not published on any app store.

## Core Value

Zero unapproved videos reach the child. Every video displayed must have `status = 'approved'` in the database. If the backend is unreachable, show cached content — never fall back to live YouTube results.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] REQ-01: YouTube-clone UI — white background, #FF0000 red accent, YouTube-style video cards, bottom tab bar (Home/Shorts/Search/You)
- [ ] REQ-02: Video feed with weighted shuffle algorithm (freshness, relevance, featured boost, repeat penalty)
- [ ] REQ-03: Video player with end-screen protection (overlay covers YouTube suggestions on video end)
- [ ] REQ-04: Search — returns only approved videos; unapproved results go to pending + Telegram notification
- [ ] REQ-05: Shorts vertical feed tab for videos under 60 seconds
- [ ] REQ-06: Parent control via Telegram bot (add/block/import/search/stats/mood/remote play — 25+ commands)
- [ ] REQ-07: Eye-care system — progressive dimming (30min), grayscale (60min), break reminders (every 20min)
- [ ] REQ-08: Daily time budget + schedule windows with lock screens
- [ ] REQ-09: PIN-gated parent settings screen
- [ ] REQ-10: Discovery engine — daily cron job finds new videos, sends to parent for approval via Telegram
- [ ] REQ-11: Offline mode — cached feed served when backend unreachable
- [ ] REQ-12: Voice search for toddler (expo-speech-recognition, requires dev build)
- [ ] REQ-13: Mood modes (calm/learn/fun) change feed weighting via Telegram commands
- [ ] REQ-14: Remote control — parent can play specific video on child's device via Telegram

### Out of Scope

- Fake charging screen — deferred (not needed now)
- Reward stars system — deferred (not needed now)
- Sleep/bedtime mode — deferred (not needed now)
- App store publishing — app is sideloaded only
- Multi-user/multi-child support — single child, single device
- Login/authentication system — one user (the child)
- TypeScript — plain JavaScript for simplicity

## Context

- Developer has zero app development experience — building this entirely with AI coding assistants
- Single child (3 years old) who cannot read, navigates by thumbnails, colors, and voice
- Parent spends 10-15 min/day managing content via Telegram
- YouTube IFrame API `rel: false` only restricts related videos to same channel since Sept 2018 — end-screen overlay protection is mandatory
- `modestbranding` deprecated by YouTube Aug 2023 — must NOT be included in player params
- `expo-speech-recognition` requires development build (not Expo Go) — voice search added in later phase

## Constraints

- **Tech Stack**: React Native + Expo SDK 52+, Express.js, Supabase, Grammy — no deviations without approval
- **Styling**: NativeWind/Tailwind only — no StyleSheet.create, no styled-components
- **Language**: Plain JavaScript only — no TypeScript
- **Hosting**: Railway (backend) + Supabase Cloud (database) — both free tier
- **YouTube Quota**: 10,000 units/day — discovery engine budgeted at ~560 units/day
- **Security Model**: Server-only DB access, PIN header for write endpoints, approved-only content filtering
- **Expo Compatibility**: All packages must be Expo-compatible; flag anything requiring `npx expo prebuild`

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| expo-speech-recognition over @react-native-voice/voice | @react-native-voice/voice is deprecated (4 years stale) | — Pending |
| End-screen overlay protection pattern | YouTube `rel: false` doesn't fully disable related videos since Sept 2018 | — Pending |
| No modestbranding in player params | Deprecated by YouTube Aug 2023, has no effect | — Pending |
| Supabase JS client only (no raw SQL) | Consistency, portability, matches developer experience level | — Pending |
| Polling over WebSockets for remote control | Simplicity — single user, 5-second poll interval is sufficient | — Pending |

---

_Last updated: 2026-02-16 after project initialization_
