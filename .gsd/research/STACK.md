# Technology Stack Assessment

**Project:** KidVault
**Researched:** February 16, 2026

## PRD-Specified Stack: Verification Results

### Core Framework (Mobile)

| Technology | PRD Version | Current Version | Status | Notes |
| ---------- | ----------- | --------------- | ------ | ----- |
| React Native + Expo | SDK 52+ | SDK 52 | ✅ CURRENT | Stable, well-supported |
| expo-router | v4+ | v4+ | ✅ CURRENT | File-based routing, stable |
| NativeWind | v4+ | v4.2.1 | ✅ CURRENT | 611K weekly downloads |
| Zustand | v4+ | v4+ | ✅ CURRENT | Lightweight, perfect for this project |
| react-native-youtube-iframe | v2.3+ | v2.4.1 | ✅ CURRENT | 103K weekly downloads, Expo-compatible |
| Axios | v1.6+ | v1.7+ | ✅ CURRENT | Standard HTTP client |
| expo-image | Latest | Latest | ✅ CURRENT | Expo-native, replaces RN Image |
| @react-native-voice/voice | Latest | v3.2.4 | ❌ DEPRECATED | Last published 4 YEARS ago. Deprecated in favor of `expo-speech-recognition` |

### Backend

| Technology | PRD Version | Current Version | Status | Notes |
| ---------- | ----------- | --------------- | ------ | ----- |
| Node.js | v20 LTS | v20 LTS / v22 LTS | ✅ CURRENT | v20 is in LTS maintenance |
| Express.js | v4.18+ | v4.21+ | ✅ CURRENT | Stable, well-supported |
| Supabase (PostgreSQL) | Latest | Latest | ✅ CURRENT | Free tier sufficient for single-user |
| @supabase/supabase-js | v2+ | v2+ | ✅ CURRENT | Official client |
| googleapis | v130+ | v146+ | ✅ CURRENT | Official Google API client |
| grammy | v1.20+ | v1.40.0 | ✅ CURRENT | 1.1M weekly downloads, actively maintained |
| node-cron | v3+ | v3+ | ✅ CURRENT | Simple cron scheduling |

### Hosting

| Technology | PRD Tier | Status | Notes |
| ---------- | -------- | ------ | ----- |
| Railway | Free tier | ⚠️ CHECK | Railway's free tier has changed over time — verify current limits (500 hours/month, $5 credit) |
| Supabase Cloud | Free tier | ✅ CURRENT | 500MB DB, 1GB file storage, sufficient for single-user |

## Required Fix: Voice Input Library

### Problem
`@react-native-voice/voice` is deprecated. NPM page explicitly states:
> *"This package is deprecated. Use expo-speech-recognition instead."*

Last published: 4 years ago. No updates, no maintenance.

### Solution: `expo-speech-recognition`
- **Version:** 3.1.0 (published 20 days ago)
- **Weekly downloads:** 51,472
- **Expo compatibility:** YES — uses Expo config plugin
- **API style:** Hook-based (`useSpeechRecognitionEvent`) — aligns with PRD's functional component convention
- **Requires:** `npx expo prebuild` (config plugin) — **will NOT work in Expo Go**

### Migration Impact

| Aspect | @react-native-voice/voice | expo-speech-recognition |
| ------ | ------------------------- | ---------------------- |
| API style | Class-based listeners | Hook-based (`useSpeechRecognitionEvent`) |
| Expo Go | ❌ Not supported | ❌ Not supported (needs dev build) |
| Expo config plugin | Yes (deprecated) | Yes (active) |
| Permissions handling | Manual | Built-in `requestPermissionsAsync()` |
| Platform support | iOS, Android | iOS, Android, Web |

### Updated VoiceSearchButton.js guidance
```javascript
// ✅ New: expo-speech-recognition
import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent,
} from "expo-speech-recognition";

// ❌ Old: @react-native-voice/voice (DEPRECATED)
// import Voice from '@react-native-voice/voice';
```

## Missing from Tech Stack (Used in PRD but not listed)

| Library | Where Used | Should Add? |
| ------- | ---------- | ----------- |
| `@react-native-async-storage/async-storage` | Section 11 (Cache implementation) | YES — required for offline caching |
| `lottie-react-native` | Section 3 (assets: owl.json, moon.json, stars.json) | YES — required for eye-care and sleep animations |
| `react-native-color-matrix-image-filters` | Section 8 (grayscale filter) | MAYBE — PRD offers fallback approach |

## Updated Tech Stack Table (Corrected)

| Layer | Technology | Version |
|-------|-----------|---------|
| Mobile Framework | React Native + Expo | SDK 52+ |
| Routing | expo-router (file-based) | v4+ |
| Styling | NativeWind (Tailwind CSS for RN) | v4+ |
| State Management | Zustand | v4+ |
| Video Player | react-native-youtube-iframe | v2.3+ |
| HTTP Client | Axios | v1.6+ |
| Image Loading | expo-image | Latest |
| Voice Input | **expo-speech-recognition** | **v3+** |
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

## Sources

- npm: @react-native-voice/voice — https://www.npmjs.com/package/@react-native-voice/voice (deprecation confirmed)
- npm: expo-speech-recognition — https://www.npmjs.com/package/expo-speech-recognition (v3.1.0, active)
- npm: react-native-youtube-iframe — https://www.npmjs.com/package/react-native-youtube-iframe (v2.4.1)
- npm: nativewind — https://www.npmjs.com/package/nativewind (v4.2.1)
- npm: grammy — https://www.npmjs.com/package/grammy (v1.40.0)
- YouTube Player Parameters — https://developers.google.com/youtube/player_parameters (official docs)
