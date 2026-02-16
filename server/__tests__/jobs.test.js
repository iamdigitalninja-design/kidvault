jest.mock('../services/supabase');
jest.mock('../services/youtube');

const { buildChildProfile, calculateRelevance, containsBlacklistedWords, DISCOVERY_QUERIES } = require('../jobs/discovery');
const { runHealthcheck } = require('../jobs/healthcheck');
const { runAnalytics } = require('../jobs/analytics');
const supabase = require('../services/supabase');

// Reset mocks before each test
beforeEach(() => {
  jest.clearAllMocks();
});

describe('Discovery Engine', () => {
  describe('DISCOVERY_QUERIES', () => {
    test('has queries for all expected categories', () => {
      const expectedCategories = ['nursery', 'animals', 'alphabet', 'numbers', 'colors', 'stories', 'vehicles', 'nature', 'general'];
      for (const cat of expectedCategories) {
        expect(DISCOVERY_QUERIES[cat]).toBeDefined();
        expect(Array.isArray(DISCOVERY_QUERIES[cat])).toBe(true);
        expect(DISCOVERY_QUERIES[cat].length).toBeGreaterThan(0);
      }
    });
  });

  describe('containsBlacklistedWords', () => {
    test('detects blacklisted words in title', () => {
      expect(containsBlacklistedWords('Scary Monster Video', ['scary', 'horror'])).toBe(true);
      expect(containsBlacklistedWords('Fun Kids Song', ['scary', 'horror'])).toBe(false);
    });

    test('is case insensitive', () => {
      expect(containsBlacklistedWords('SCARY video', ['scary'])).toBe(true);
      expect(containsBlacklistedWords('scary video', ['SCARY'])).toBe(true);
    });

    test('returns false for empty blacklist', () => {
      expect(containsBlacklistedWords('Any title', [])).toBe(false);
    });
  });

  describe('calculateRelevance', () => {
    const baseVideo = {
      channelId: 'UC123',
      duration: 300, // 5 min (sweet spot)
      viewCount: 5000000,
      publishedAt: new Date().toISOString(),
    };

    const baseProfile = {
      topCategories: ['nursery', 'animals'],
      watchedChannels: ['UC123', 'UC456'],
      totalWatched: 50,
    };

    test('boosts familiar channels', () => {
      const score1 = calculateRelevance(baseVideo, baseProfile);
      const score2 = calculateRelevance({ ...baseVideo, channelId: 'UC999' }, baseProfile);
      expect(score1).toBeGreaterThan(score2);
    });

    test('boosts videos in duration sweet spot (2-10 min)', () => {
      const shortVideo = { ...baseVideo, duration: 30 };
      const sweetSpot = { ...baseVideo, duration: 300 };
      const longVideo = { ...baseVideo, duration: 3600 };

      const scoreShort = calculateRelevance(shortVideo, baseProfile);
      const scoreSweet = calculateRelevance(sweetSpot, baseProfile);
      const scoreLong = calculateRelevance(longVideo, baseProfile);

      expect(scoreSweet).toBeGreaterThan(scoreShort);
      expect(scoreSweet).toBeGreaterThan(scoreLong);
    });

    test('boosts popular videos', () => {
      const popular = { ...baseVideo, viewCount: 15000000 };
      const unpopular = { ...baseVideo, viewCount: 100 };

      expect(calculateRelevance(popular, baseProfile)).toBeGreaterThan(
        calculateRelevance(unpopular, baseProfile)
      );
    });

    test('boosts recent videos', () => {
      const recent = { ...baseVideo, publishedAt: new Date().toISOString() };
      const old = { ...baseVideo, publishedAt: new Date('2020-01-01').toISOString() };

      expect(calculateRelevance(recent, baseProfile)).toBeGreaterThan(
        calculateRelevance(old, baseProfile)
      );
    });
  });

  describe('buildChildProfile', () => {
    test('returns defaults when no watch history', async () => {
      // Mock empty watch history
      supabase.from = jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          gte: jest.fn().mockResolvedValue({ data: [], error: null }),
        }),
      });

      const profile = await buildChildProfile();
      expect(profile.topCategories).toContain('general');
      expect(profile.topCategories.length).toBeGreaterThanOrEqual(3);
      expect(profile.totalWatched).toBe(0);
    });

    test('extracts top categories from watch history', async () => {
      // First call: watch history
      const watchHistoryResult = {
        data: [
          { youtube_id: 'vid1' },
          { youtube_id: 'vid1' },
          { youtube_id: 'vid2' },
          { youtube_id: 'vid3' },
        ],
        error: null,
      };

      // Second call: video details
      const videoDetailsResult = {
        data: [
          { youtube_id: 'vid1', category: 'nursery', channel_id: 'UC1' },
          { youtube_id: 'vid2', category: 'animals', channel_id: 'UC2' },
          { youtube_id: 'vid3', category: 'nursery', channel_id: 'UC1' },
        ],
        error: null,
      };

      let callCount = 0;
      supabase.from = jest.fn().mockImplementation(() => ({
        select: jest.fn().mockImplementation(() => {
          callCount++;
          if (callCount === 1) {
            // watch_history query
            return { gte: jest.fn().mockResolvedValue(watchHistoryResult) };
          } else {
            // videos query
            return { in: jest.fn().mockResolvedValue(videoDetailsResult) };
          }
        }),
      }));

      const profile = await buildChildProfile();
      expect(profile.topCategories[0]).toBe('nursery'); // most watched
      expect(profile.watchedChannels).toContain('UC1');
      expect(profile.totalWatched).toBe(4);
    });
  });
});

describe('Healthcheck', () => {
  test('returns zero when no approved videos', async () => {
    supabase.from = jest.fn().mockReturnValue({
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockResolvedValue({ data: [], error: null }),
      }),
    });

    const result = await runHealthcheck(null);
    expect(result.checked).toBe(0);
    expect(result.unavailable).toBe(0);
  });
});

describe('Analytics', () => {
  test('generates report with zero data gracefully', async () => {
    // Mock all Supabase calls to return empty data
    supabase.from = jest.fn().mockReturnValue({
      select: jest.fn().mockReturnValue({
        gte: jest.fn().mockResolvedValue({ data: [], error: null }),
        eq: jest.fn().mockResolvedValue({ data: [], error: null, count: 0 }),
        in: jest.fn().mockResolvedValue({ data: [], error: null }),
      }),
    });

    const report = await runAnalytics(null);
    expect(report.totalWatched).toBe(0);
    expect(report.totalMinutes).toBe(0);
    expect(report.totalSearches).toBe(0);
  });
});
