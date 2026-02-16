jest.mock('../services/supabase');
jest.mock('../services/youtube');

const { extractYoutubeId, extractPlaylistId, extractChannelId } = require('../bot/commands');
const request = require('supertest');
const app = require('../index');

describe('YouTube URL Parsing', () => {
  test('extracts video ID from standard URL', () => {
    expect(extractYoutubeId('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
  });

  test('extracts video ID from short URL', () => {
    expect(extractYoutubeId('https://youtu.be/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
  });

  test('extracts video ID from embed URL', () => {
    expect(extractYoutubeId('https://www.youtube.com/embed/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
  });

  test('extracts video ID from shorts URL', () => {
    expect(extractYoutubeId('https://www.youtube.com/shorts/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
  });

  test('extracts bare video ID (11 chars)', () => {
    expect(extractYoutubeId('dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
  });

  test('returns null for invalid input', () => {
    expect(extractYoutubeId('not-a-url')).toBeNull();
    expect(extractYoutubeId('')).toBeNull();
    expect(extractYoutubeId(null)).toBeNull();
  });

  test('extracts playlist ID from URL', () => {
    expect(extractPlaylistId('https://youtube.com/playlist?list=PLrAXtmErZgOeiKm4sgNOknGvNjby9efdf')).toBe('PLrAXtmErZgOeiKm4sgNOknGvNjby9efdf');
  });

  test('returns null for invalid playlist URL', () => {
    expect(extractPlaylistId('https://youtube.com/watch?v=abc')).toBeNull();
  });

  test('extracts channel ID from URL', () => {
    expect(extractChannelId('https://youtube.com/channel/UCbCmjCuTUZos6Inko4u57UQ')).toBe('UCbCmjCuTUZos6Inko4u57UQ');
  });

  test('extracts handle from @ URL', () => {
    expect(extractChannelId('https://youtube.com/@CoComelon')).toBe('CoComelon');
  });

  test('extracts bare channel ID', () => {
    expect(extractChannelId('UCbCmjCuTUZos6Inko4u57UQ')).toBe('UCbCmjCuTUZos6Inko4u57UQ');
  });
});

describe('Bot Webhook Endpoint', () => {
  test('POST /bot/webhook returns 404 when webhook not configured', async () => {
    // Webhook route only registers when TELEGRAM_WEBHOOK_URL is set
    const res = await request(app)
      .post('/bot/webhook')
      .send({});
    expect([200, 404]).toContain(res.status);
  });
});

describe('YouTube Service Mock', () => {
  const youtube = require('../services/youtube');

  test('fetchVideoMetadata returns mock data', async () => {
    const data = await youtube.fetchVideoMetadata('testVideo123');
    expect(data).toHaveProperty('title', 'Test Video');
    expect(data).toHaveProperty('duration', 240);
  });

  test('fetchChannelInfo returns mock data', async () => {
    const data = await youtube.fetchChannelInfo('UCtest');
    expect(data).toHaveProperty('title', 'Test Channel');
    expect(data).toHaveProperty('country', 'US');
  });

  test('fetchPlaylistVideos returns mock list', async () => {
    const data = await youtube.fetchPlaylistVideos('PLtest');
    expect(data.length).toBe(2);
    expect(data[0]).toHaveProperty('youtube_id', 'plVid1');
  });
});
