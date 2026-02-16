# Domain Pitfalls: KidVault

**Domain:** Parent-controlled YouTube wrapper for toddlers
**Researched:** February 16, 2026

## Critical Pitfalls

Mistakes that would cause the #1 rule to be violated ("zero unapproved videos reach the child") or require major rework.

### Pitfall 1: YouTube `rel` Parameter Does NOT Disable Related Videos

**What goes wrong:** The PRD states `rel: false` as "the single most important prop" that "prevents YouTube from showing its own recommendations." This is **partially incorrect**. Since September 25, 2018, `rel: 0` only restricts related videos to the **same channel** — it does NOT disable them. Related videos from the same channel will still appear at the end of playback.

**Why it happens:** YouTube changed this behavior in 2018 and many tutorials/docs still reference the old behavior. The PRD was likely written based on outdated information.

**Consequences:** A 3-year-old could tap on an unapproved video from the same channel shown in YouTube's end screen. This directly violates the #1 non-negotiable rule.

**Prevention:**
1. Still set `rel: false` (same-channel is safer than random YouTube)
2. Listen for `ended` state via `onChangeState` callback
3. When video ends, immediately overlay the end screen with your own "up next" UI or navigate back to the feed
4. Consider setting `end` parameter to `duration - 2` to cut off before end screen appears

**Detection:** Test by letting a video play to completion and observing if YouTube's end screen with related thumbnails appears.

**Confidence:** HIGH — verified on official YouTube Player Parameters documentation

### Pitfall 2: `modestbranding` is Deprecated (No-Op)

**What goes wrong:** PRD specifies `modestbranding: true` in player params. This parameter was deprecated August 15, 2023 and has **no effect**. YouTube will show its branding however it sees fit.

**Why it happens:** Parameter still accepted without error, so devs don't realize it's doing nothing.

**Consequences:** LOW — YouTube logo may appear, but this is cosmetic. Won't break functionality. However, leaving deprecated params in code creates confusion.

**Prevention:** Remove `modestbranding` from player params. Document why it was removed so future AI assistants don't re-add it.

**Confidence:** HIGH — verified on official YouTube docs revision history (August 15, 2023 deprecation announcement)

### Pitfall 3: `@react-native-voice/voice` is Deprecated

**What goes wrong:** Installing a deprecated library that hasn't been updated in 4 years. It may not compile with current Expo SDK, and will receive no security patches.

**Why it happens:** Library was popular and well-known. Many tutorials still reference it.

**Consequences:** Build failures, runtime crashes, or simply non-functional voice input. Child can't use voice search, a key UX feature for a 3-year-old who can't type.

**Prevention:** Use `expo-speech-recognition` v3.1.0 instead. It's actively maintained, Expo-native, and provides a cleaner hook-based API.

**Detection:** npm deprecation warning during install. npm page explicitly says "This package is deprecated."

**Confidence:** HIGH — verified on npm

## Moderate Pitfalls

Mistakes that cause delays, confusing bugs, or technical debt.

### Pitfall 4: Expo Go Limitations with Native Modules

**What goes wrong:** Developer expects to test all features in Expo Go, but `expo-speech-recognition` (and potentially `lottie-react-native`) require native modules that aren't available in Expo Go.

**Prevention:**
- Plan for a **development build** (`npx expo prebuild`) from Phase 4 onwards
- Use Expo Go for Phases 1-3 (feed, player, basic UI)
- Switch to dev build when adding voice input
- Document this transition in the project plan

### Pitfall 5: YouTube API Quota Exhaustion

**What goes wrong:** Discovery cron + child searches + parent searches burn through 10,000 daily units. A single search costs 100 units (max 100 searches/day). With discovery running daily, you could hit limits fast.

**Prevention:**
- PRD already addresses this (max 50 searches/day, cache everything, rotate keys)
- Implementation: add a quota counter that tracks daily usage and stops API calls when approaching limit
- Discovery engine should run during off-hours and batch efficiently

### Pitfall 6: Grayscale Implementation on React Native

**What goes wrong:** True CSS grayscale filters don't exist in React Native. `react-native-color-matrix-image-filters` may have Expo compatibility issues. The fallback approach (gray overlay) doesn't actually desaturate content — it just dims it with a gray tint.

**Prevention:**
- PRD already acknowledges this with a fallback approach
- Test `react-native-color-matrix-image-filters` early in development
- If it doesn't work with Expo, the gray overlay approach is acceptable (the goal is to make the screen less appealing, not achieve perfect grayscale)
- Alternative: reduce brightness via the device API if available

### Pitfall 7: Timer Persistence Across App States

**What goes wrong:** React Native's `AppState` listener can miss transitions (especially on Android). Timer may not accurately track total screen time if the app is repeatedly backgrounded/foregrounded.

**Prevention:**
- Store session timestamps in AsyncStorage, not just in memory
- On each foreground event, calculate elapsed time from stored timestamp
- Use `Date.now()` comparisons rather than `setInterval` counters (intervals drift and pause in background)
- PRD already specifies this approach, but implementation needs care

### Pitfall 8: Telegram Webhook Setup on Railway

**What goes wrong:** Grammy supports both long polling and webhooks. Webhooks require a publicly accessible HTTPS URL. Railway provides this, but the webhook URL must be set correctly after each deployment (URL may change on free tier).

**Prevention:**
- Use Grammy's `bot.api.setWebhook()` call during server startup
- Store webhook URL in `.env` and update it if Railway URL changes
- Consider using long polling during development (simpler) and webhooks in production

### Pitfall 9: Video Availability (Dead Videos)

**What goes wrong:** Approved videos may be deleted from YouTube, made private, or region-restricted after being added. The app shows a broken/dead video.

**Prevention:**
- PRD already specifies a `healthcheck.js` cron job for this
- Implementation: periodically call `videos.list` for all approved videos, check if they're still available
- Remove or flag unavailable videos
- Show graceful fallback if a video fails to load in the player

## Minor Pitfalls

Annoyances that are fixable but worth knowing about.

### Pitfall 10: YouTube Thumbnail Quality

**What goes wrong:** YouTube provides multiple thumbnail qualities (default, medium, high, maxres). The `default` thumbnail is low-res (120x90). Using it makes the app look cheap.

**Prevention:**
- Use `hqdefault` (480x360) or `maxresdefault` (1280x720) thumbnail URLs
- Format: `https://img.youtube.com/vi/{VIDEO_ID}/hqdefault.jpg`
- `maxresdefault` doesn't exist for all videos — fall back gracefully

### Pitfall 11: NativeWind v4 Configuration

**What goes wrong:** NativeWind v4 has a different setup process than v2. Many tutorials online cover v2. Incorrect babel/metro config leads to styles not applying.

**Prevention:**
- Follow the official NativeWind v4 docs exactly: https://nativewind.dev
- Requires `nativewind/babel` preset in `babel.config.js`
- Requires `withNativeWind` wrapper in `metro.config.js`
- Test styling works before building any components

### Pitfall 12: Time Zones for Schedule Windows

**What goes wrong:** Schedule windows (`10:00-12:00`, `16:00-17:30`) are stored without timezone info. If the server (Railway) is in a different timezone than the child's device, the schedule check on the server won't match local time.

**Prevention:**
- Store timezone in settings (e.g., `"Asia/Kolkata"`)
- OR handle schedule checks on the client side (app knows local time)
- PRD's polling approach (`GET /remote/status`) already puts some logic client-side

## Phase-Specific Warnings

| Phase Topic | Likely Pitfall | Mitigation |
| ----------- | -------------- | ---------- |
| Foundation/Setup | NativeWind v4 config | Follow official docs exactly, test early |
| Video Player | rel parameter, end screen | Implement end-screen overlay from day one |
| Telegram Bot | Webhook setup | Use long polling in dev, webhooks in prod |
| Voice Search | Deprecated library, Expo Go | Use expo-speech-recognition, switch to dev build |
| Eye-Care | Grayscale filter, timer drift | Test filters early, use timestamp-based timers |
| Discovery | API quota burn | Implement quota counter, batch wisely |
| Schedule | Timezone mismatch | Store timezone or check client-side |

## Sources

- YouTube Player Parameters official docs — https://developers.google.com/youtube/player_parameters (rel, modestbranding deprecation)
- npm: @react-native-voice/voice — https://www.npmjs.com/package/@react-native-voice/voice (deprecation notice)
- npm: expo-speech-recognition — https://www.npmjs.com/package/expo-speech-recognition (Expo Go limitation noted in docs)
- NativeWind v4 docs — https://nativewind.dev
