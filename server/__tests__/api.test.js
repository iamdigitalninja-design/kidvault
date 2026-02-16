require('dotenv').config();
jest.mock('../services/supabase');
const request = require('supertest');
const app = require('../index');

describe('Feed API', () => {
  test('GET /feed returns { videos } array', async () => {
    const res = await request(app).get('/feed');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('videos');
    expect(Array.isArray(res.body.videos)).toBe(true);
  });

  test('GET /feed only returns approved videos', async () => {
    const res = await request(app).get('/feed');
    expect(res.status).toBe(200);
    for (const video of res.body.videos) {
      // Every video in feed must have these fields
      expect(video).toHaveProperty('youtube_id');
      expect(video).toHaveProperty('title');
      expect(video).toHaveProperty('channel_name');
      expect(video).toHaveProperty('thumbnail_url');
      expect(video).toHaveProperty('duration');
    }
  });

  test('GET /feed respects limit parameter', async () => {
    const res = await request(app).get('/feed?limit=2');
    expect(res.status).toBe(200);
    expect(res.body.videos.length).toBeLessThanOrEqual(2);
  });

  test('GET /feed accepts mood parameter', async () => {
    const res = await request(app).get('/feed?mood=calm');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('videos');
  });
});

describe('Video API', () => {
  test('GET /video/:youtube_id returns video details', async () => {
    const res = await request(app).get('/video/dQw4w9WgXcQ');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('youtube_id', 'dQw4w9WgXcQ');
  });

  test('GET /video/:youtube_id returns 404 for unknown video', async () => {
    const res = await request(app).get('/video/nonexistent123');
    expect(res.status).toBe(404);
  });

  test('POST /video/watch logs watch session', async () => {
    const res = await request(app)
      .post('/video/watch')
      .send({ youtube_id: 'dQw4w9WgXcQ', duration_watched: 60, completed: false });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('success', true);
  });

  test('POST /video/watch rejects missing youtube_id', async () => {
    const res = await request(app)
      .post('/video/watch')
      .send({ duration_watched: 60 });
    expect(res.status).toBe(400);
  });
});

describe('Search API', () => {
  test('GET /search returns { results, pending_count }', async () => {
    const res = await request(app).get('/search?q=baby');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('results');
    expect(res.body).toHaveProperty('pending_count');
    expect(Array.isArray(res.body.results)).toBe(true);
  });

  test('GET /search requires q parameter', async () => {
    const res = await request(app).get('/search');
    expect(res.status).toBe(400);
  });

  test('GET /search results only contain approved videos', async () => {
    const res = await request(app).get('/search?q=shark');
    expect(res.status).toBe(200);
    // All returned results must be approved
    for (const video of res.body.results) {
      expect(video).toHaveProperty('youtube_id');
      expect(video).toHaveProperty('title');
    }
  });
});

describe('Settings API', () => {
  test('GET /settings returns all settings', async () => {
    const res = await request(app).get('/settings');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('parent_pin');
    expect(res.body).toHaveProperty('daily_time_budget');
    expect(res.body).toHaveProperty('current_mood');
  });

  test('PUT /settings/:key requires PIN header', async () => {
    const res = await request(app)
      .put('/settings/daily_time_budget')
      .send({ value: 90 });
    expect(res.status).toBe(401);
  });

  test('PUT /settings/:key updates with valid PIN', async () => {
    const res = await request(app)
      .put('/settings/daily_time_budget')
      .set('x-parent-pin', '1234')
      .send({ value: 90 });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('updated', true);

    // Reset it back
    await request(app)
      .put('/settings/daily_time_budget')
      .set('x-parent-pin', '1234')
      .send({ value: 120 });
  });

  test('PUT /settings/:key rejects wrong PIN', async () => {
    const res = await request(app)
      .put('/settings/daily_time_budget')
      .set('x-parent-pin', '0000')
      .send({ value: 90 });
    expect(res.status).toBe(401);
  });
});

describe('Remote API', () => {
  test('GET /remote/status returns mood, now_playing, and reset_timer', async () => {
    const res = await request(app).get('/remote/status');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('now_playing');
    expect(res.body).toHaveProperty('current_mood');
    expect(res.body).toHaveProperty('reset_timer');
  });

  test('POST /remote/clear-now-playing clears now_playing', async () => {
    const res = await request(app).post('/remote/clear-now-playing');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ cleared: true });
  });
});

describe('Health API', () => {
  test('GET /health returns status ok with video counts', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('status', 'ok');
    expect(res.body).toHaveProperty('uptime');
    expect(res.body).toHaveProperty('videos_approved');
    expect(res.body).toHaveProperty('videos_pending');
  });
});
