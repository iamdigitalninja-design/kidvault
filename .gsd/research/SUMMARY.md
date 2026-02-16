# Research Summary: KidVault PRD Completeness & Feasibility

**Domain:** Private parent-controlled YouTube wrapper (React Native + Express + Telegram bot)
**Researched:** February 16, 2026
**Overall confidence:** HIGH

## Executive Summary

The KidVault PRD (`copilot-instructions.md`) is one of the most detailed and well-structured PRDs I've evaluated. It covers project identity, tech stack, project structure, database schema, API endpoints, Telegram bot commands, feed algorithm, eye-care system, coding conventions, YouTube API usage, offline caching, UX details, environment variables, testing checklist, and anti-patterns — **16 comprehensive sections across 771 lines**.

**Verdict: YES, this project can be built.** The PRD is 90-95% complete and buildable as-is. There are a few issues that need correction before development begins (one deprecated library, two deprecated YouTube parameters, and some minor gaps), but none are blockers — they all have clear drop-in fixes.

The tech stack is well-chosen and internally consistent. All specified libraries are actively maintained (with one exception noted below), compatible with each other, and appropriate for a solo-developer AI-assisted project. The architecture (React Native app → Express API → Supabase DB, with Telegram bot for parent control) is clean and achievable on free-tier hosting.

## Key Findings

**✅ Stack is solid:** 15 of 16 specified technologies are current, maintained, and compatible.
**⚠️ One deprecated library:** `@react-native-voice/voice` is deprecated (last published 4 years ago). The npm page explicitly says: *"This package is deprecated. Use expo-speech-recognition instead."* → Replace with `expo-speech-recognition` v3.1.0.
**⚠️ Two deprecated YouTube params:** `modestbranding` is deprecated and has no effect (since Aug 2023). `rel: false` doesn't fully disable related videos — since Sept 2018, it only restricts them to the same channel (still shows related videos, just from the same channel).
**✅ Architecture is correct:** App → Server → DB pattern with no direct client-DB access is the right approach.
**✅ Feature scope is realistic:** For a single-user sideloaded app, the feature set is ambitious but achievable in phases.

## Key Findings Detail

### 1. `@react-native-voice/voice` is DEPRECATED ❌
- **Status:** Last published 4 years ago (v3.2.4). NPM page shows deprecation notice.
- **Replacement:** `expo-speech-recognition` v3.1.0 (published 20 days ago, 51K weekly downloads)
- **Impact:** Must update PRD Section 2 (Tech Stack) and `VoiceSearchButton.js` component guidance
- **Severity:** MEDIUM — drop-in replacement exists, but requires `npx expo prebuild` (config plugin), which the PRD acknowledges as acceptable for Expo-compatible packages
- **Confidence:** HIGH (verified on npm)

### 2. `modestbranding` Parameter is Deprecated ⚠️
- **Status:** Deprecated since August 15, 2023 per official YouTube docs. Has NO effect.
- **Impact:** PRD Section 10 specifies `modestbranding: true` in player params. Won't cause errors but is dead code.
- **Severity:** LOW — cosmetic only, remove from PRD to avoid confusion
- **Confidence:** HIGH (verified on official YouTube Player Parameters page)

### 3. `rel: false` Doesn't Fully Block Related Videos ⚠️
- **Status:** Since September 25, 2018, `rel: 0` does NOT disable related videos. It only restricts them to the **same channel** as the video just played.
- **Impact:** This is described as "the single most important prop" in PRD Section 15, with the claim it prevents YouTube from showing recommendations. **This claim is partially incorrect.** Related videos from the same channel WILL still appear at end of playback.
- **Mitigation:** Still set `rel: false` (same-channel is better than random YouTube), but add additional protection: use the `onChangeState` callback to detect `ended` state and immediately navigate away from the player or overlay the end screen.
- **Severity:** HIGH — directly impacts the #1 non-negotiable rule ("zero unapproved videos reach the child")
- **Confidence:** HIGH (verified on official YouTube Player Parameters documentation, revision history August 23, 2018)

### 4. `modestbranding` in `react-native-youtube-iframe`
- **Status:** The library (`react-native-youtube-iframe` v2.4.1) passes `modestbranding` through to the YouTube IFrame API. Since YouTube deprecated it, it's a no-op.
- **Confidence:** HIGH

## Implications for Roadmap

Based on research, suggested phase structure:

1. **Phase 1: Foundation & Scaffold** - Project setup, Expo config, NativeWind, Supabase schema, Express server skeleton
   - Addresses: Project structure, database schema, basic server
   - Avoids: Starting with complex features before infrastructure is stable

2. **Phase 2: Core Feed & Video Playback** - VideoCard, feed API, YouTube player with end-screen protection
   - Addresses: Table-stakes features (feed, playback)
   - Avoids: The `rel` parameter pitfall — implement end-screen overlay from day one

3. **Phase 3: Telegram Bot (Core Commands)** - `/add`, `/block`, `/feed`, `/stats` + inline keyboards
   - Addresses: Parent control workflow, content curation pipeline

4. **Phase 4: Search & Voice** - Search API, `expo-speech-recognition` integration, pending→Telegram flow
   - Addresses: Child search UX, content safety on search
   - Note: Needs `npx expo prebuild` for voice — plan a development build here

5. **Phase 5: Eye-Care & Screen Time** - Timer system, dimming overlay, grayscale, budget exhaustion, schedule lock
   - Addresses: Parental wellbeing features
   - Avoids: Timer state machine complexity — needs careful implementation

6. **Phase 6: Discovery, Cron Jobs & Polish** - Daily suggestions, analytics, fake charging screen, sleep mode, reward stars
   - Addresses: Differentiator features, automation

**Phase ordering rationale:**
- Foundation must come first (obvious)
- Feed/player before Telegram (can't test bot without seeing results)
- Telegram before search (need content in DB to search against)
- Eye-care after core features work (it's an overlay system, orthogonal to content)
- Discovery/polish last (depends on all other systems working)

**Research flags for phases:**
- Phase 2: Needs deeper research on end-screen overlay strategy for `rel` limitation
- Phase 4: Voice input requires development build, not Expo Go — flag for developer awareness
- Phase 5: Grayscale filter approach needs prototyping — `react-native-color-matrix-image-filters` may have Expo compatibility issues

## Confidence Assessment

| Area         | Confidence | Notes |
| ------------ | ---------- | ----- |
| Stack        | HIGH       | All libraries verified on npm with current versions, except voice input which has clear replacement |
| Features     | HIGH       | Feature set is well-defined and achievable, no ambiguous requirements |
| Architecture | HIGH       | Standard pattern, well-documented, appropriate for scale (single user) |
| Pitfalls     | HIGH       | Critical `rel` parameter issue verified with official YouTube documentation |

## Gaps to Address

1. **End-screen protection strategy** — PRD needs to specify what happens when video ends (overlay? auto-navigate? both?)
2. **Voice input library swap** — Update tech stack table and component references from `@react-native-voice/voice` to `expo-speech-recognition`
3. **Expo Go vs Development Build** — PRD doesn't clearly call out that voice input won't work in Expo Go (requires native modules via config plugin)
4. **Lottie animations** — PRD references `owl.json`, `moon.json`, `stars.json` Lottie files but doesn't list `lottie-react-native` in the tech stack
5. **AsyncStorage** — Used in cache implementation (Section 11) but not listed in tech stack. Should specify `@react-native-async-storage/async-storage`
6. **Error handling for Supabase queries** — The database rules section doesn't specify retry/fallback patterns for DB operations
7. **Webhook vs Long Polling for Telegram** — PRD mentions webhook URL in env vars but doesn't specify the setup flow (grammy supports both)
