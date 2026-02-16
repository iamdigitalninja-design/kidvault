// Mock YouTube service for testing
module.exports = {
  fetchVideoMetadata: jest.fn().mockResolvedValue({
    youtubeId: 'testVideo123',
    title: 'Test Video',
    channelTitle: 'Test Channel',
    channelId: 'UCtest',
    channelCountry: 'US',
    thumbnail: 'https://img.youtube.com/vi/testVideo123/maxresdefault.jpg',
    duration: 240,
    viewCount: 1000000,
    publishedAt: '2025-01-01T00:00:00Z',
    description: 'Test description',
  }),

  fetchVideosBatch: jest.fn().mockResolvedValue([]),

  fetchChannelInfo: jest.fn().mockResolvedValue({
    channelId: 'UCtest',
    title: 'Test Channel',
    country: 'US',
    subscriberCount: 500000,
    videoCount: 100,
    thumbnail: 'https://example.com/thumb.jpg',
  }),

  fetchPlaylistVideos: jest.fn().mockResolvedValue([
    {
      youtube_id: 'plVid1',
      title: 'Playlist Video 1',
      channelTitle: 'Test Channel',
      channelId: 'UCtest',
      thumbnail: 'https://img.youtube.com/vi/plVid1/maxresdefault.jpg',
      duration: 180,
    },
    {
      youtube_id: 'plVid2',
      title: 'Playlist Video 2',
      channelTitle: 'Test Channel',
      channelId: 'UCtest',
      thumbnail: 'https://img.youtube.com/vi/plVid2/maxresdefault.jpg',
      duration: 300,
    },
  ]),

  fetchChannelVideos: jest.fn().mockResolvedValue([
    {
      youtube_id: 'chVid1',
      title: 'Channel Video 1',
      channelTitle: 'Test Channel',
      channelId: 'UCtest',
      thumbnail: 'https://img.youtube.com/vi/chVid1/maxresdefault.jpg',
      duration: 200,
    },
  ]),

  searchYouTube: jest.fn().mockResolvedValue([]),

  parseDuration: jest.fn((iso) => {
    if (!iso) return 0;
    const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
    if (!match) return 0;
    return (parseInt(match[1] || 0) * 3600) + (parseInt(match[2] || 0) * 60) + parseInt(match[3] || 0);
  }),
};
