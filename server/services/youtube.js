const { google } = require('googleapis');

// Get current API key (supports rotation)
let currentKeyIndex = 0;
function getApiKey() {
  const keys = [];
  for (let i = 1; i <= 5; i++) {
    const key = process.env[`YOUTUBE_API_KEY_${i}`];
    if (key && key !== 'placeholder') keys.push(key);
  }
  if (keys.length === 0) return null;
  return keys[currentKeyIndex % keys.length];
}

function rotateApiKey() {
  currentKeyIndex++;
}

function getYoutubeClient() {
  const key = getApiKey();
  if (!key) return null;
  return google.youtube({ version: 'v3', auth: key });
}

// Parse ISO 8601 duration to seconds (PT1H2M3S → 3723)
function parseDuration(isoDuration) {
  if (!isoDuration) return 0;
  const match = isoDuration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 0;
  const hours = parseInt(match[1] || 0);
  const minutes = parseInt(match[2] || 0);
  const seconds = parseInt(match[3] || 0);
  return hours * 3600 + minutes * 60 + seconds;
}

// Fetch metadata for a single video
async function fetchVideoMetadata(youtubeId) {
  const youtube = getYoutubeClient();
  if (!youtube) {
    console.warn('YouTube API not configured — returning null');
    return null;
  }

  try {
    const response = await youtube.videos.list({
      part: 'snippet,contentDetails,statistics',
      id: youtubeId,
    });

    const item = response.data.items?.[0];
    if (!item) return null;

    return {
      youtubeId: item.id,
      title: item.snippet.title,
      channelTitle: item.snippet.channelTitle,
      channelId: item.snippet.channelId,
      channelCountry: null, // Need separate channel.list call for this
      thumbnail: item.snippet.thumbnails?.maxres?.url ||
                 item.snippet.thumbnails?.high?.url ||
                 item.snippet.thumbnails?.medium?.url ||
                 `https://img.youtube.com/vi/${youtubeId}/maxresdefault.jpg`,
      duration: parseDuration(item.contentDetails?.duration),
      viewCount: parseInt(item.statistics?.viewCount || 0),
      publishedAt: item.snippet.publishedAt,
      description: item.snippet.description,
    };
  } catch (error) {
    console.error('YouTube API error (fetchVideoMetadata):', error.message);
    if (error.code === 403) rotateApiKey(); // Quota exceeded, try next key
    return null;
  }
}

// Fetch metadata for multiple videos in batch (saves quota)
async function fetchVideosBatch(youtubeIds) {
  const youtube = getYoutubeClient();
  if (!youtube) return [];

  try {
    // YouTube API accepts comma-separated IDs (max 50 per call)
    const results = [];
    for (let i = 0; i < youtubeIds.length; i += 50) {
      const batch = youtubeIds.slice(i, i + 50);
      const response = await youtube.videos.list({
        part: 'snippet,contentDetails,statistics',
        id: batch.join(','),
      });

      for (const item of response.data.items || []) {
        results.push({
          youtubeId: item.id,
          title: item.snippet.title,
          channelTitle: item.snippet.channelTitle,
          channelId: item.snippet.channelId,
          thumbnail: item.snippet.thumbnails?.maxres?.url ||
                     item.snippet.thumbnails?.high?.url ||
                     `https://img.youtube.com/vi/${item.id}/maxresdefault.jpg`,
          duration: parseDuration(item.contentDetails?.duration),
          viewCount: parseInt(item.statistics?.viewCount || 0),
          publishedAt: item.snippet.publishedAt,
        });
      }
    }
    return results;
  } catch (error) {
    console.error('YouTube API error (fetchVideosBatch):', error.message);
    if (error.code === 403) rotateApiKey();
    return [];
  }
}

// Fetch channel info
async function fetchChannelInfo(channelId) {
  const youtube = getYoutubeClient();
  if (!youtube) return null;

  try {
    // Handle @username format
    let params;
    if (channelId.startsWith('UC')) {
      params = { part: 'snippet,statistics', id: channelId };
    } else {
      // Try as username/handle
      params = { part: 'snippet,statistics', forHandle: channelId };
    }

    const response = await youtube.channels.list(params);
    const item = response.data.items?.[0];
    if (!item) return null;

    return {
      channelId: item.id,
      title: item.snippet.title,
      country: item.snippet.country || null,
      subscriberCount: parseInt(item.statistics?.subscriberCount || 0),
      videoCount: parseInt(item.statistics?.videoCount || 0),
      thumbnail: item.snippet.thumbnails?.default?.url,
    };
  } catch (error) {
    console.error('YouTube API error (fetchChannelInfo):', error.message);
    if (error.code === 403) rotateApiKey();
    return null;
  }
}

// Fetch videos from a playlist
async function fetchPlaylistVideos(playlistId, maxResults = 200) {
  const youtube = getYoutubeClient();
  if (!youtube) return [];

  try {
    const videos = [];
    let nextPageToken = null;

    while (videos.length < maxResults) {
      const response = await youtube.playlistItems.list({
        part: 'snippet',
        playlistId,
        maxResults: 50,
        pageToken: nextPageToken,
      });

      for (const item of response.data.items || []) {
        videos.push({
          youtube_id: item.snippet.resourceId?.videoId,
          title: item.snippet.title,
          channelTitle: item.snippet.channelTitle || item.snippet.videoOwnerChannelTitle,
          channelId: item.snippet.videoOwnerChannelId,
          thumbnail: item.snippet.thumbnails?.maxres?.url ||
                     item.snippet.thumbnails?.high?.url ||
                     `https://img.youtube.com/vi/${item.snippet.resourceId?.videoId}/maxresdefault.jpg`,
        });
      }

      nextPageToken = response.data.nextPageToken;
      if (!nextPageToken) break;
    }

    // Fetch duration info for all videos
    const ids = videos.map(v => v.youtube_id).filter(Boolean);
    const metadata = await fetchVideosBatch(ids);
    const durationMap = {};
    for (const m of metadata) {
      durationMap[m.youtubeId] = m.duration;
    }

    return videos.map(v => ({
      ...v,
      duration: durationMap[v.youtube_id] || 0,
    }));
  } catch (error) {
    console.error('YouTube API error (fetchPlaylistVideos):', error.message);
    if (error.code === 403) rotateApiKey();
    return [];
  }
}

// Fetch latest videos from a channel
async function fetchChannelVideos(channelId, count = 50) {
  const youtube = getYoutubeClient();
  if (!youtube) return [];

  try {
    // Get channel's upload playlist
    let actualChannelId = channelId;

    // If not a channel ID (UC...), resolve it
    if (!channelId.startsWith('UC')) {
      const info = await fetchChannelInfo(channelId);
      if (!info) return [];
      actualChannelId = info.channelId;
    }

    // Upload playlist ID is the channel ID with 'UC' replaced by 'UU'
    const uploadsPlaylistId = actualChannelId.replace(/^UC/, 'UU');

    const videos = [];
    let nextPageToken = null;

    while (videos.length < count) {
      const response = await youtube.playlistItems.list({
        part: 'snippet',
        playlistId: uploadsPlaylistId,
        maxResults: Math.min(50, count - videos.length),
        pageToken: nextPageToken,
      });

      for (const item of response.data.items || []) {
        videos.push({
          youtube_id: item.snippet.resourceId?.videoId,
          title: item.snippet.title,
          channelTitle: item.snippet.channelTitle || item.snippet.videoOwnerChannelTitle,
          channelId: actualChannelId,
          thumbnail: item.snippet.thumbnails?.maxres?.url ||
                     item.snippet.thumbnails?.high?.url ||
                     `https://img.youtube.com/vi/${item.snippet.resourceId?.videoId}/maxresdefault.jpg`,
        });
      }

      nextPageToken = response.data.nextPageToken;
      if (!nextPageToken) break;
    }

    // Fetch duration info
    const ids = videos.map(v => v.youtube_id).filter(Boolean);
    const metadata = await fetchVideosBatch(ids);
    const durationMap = {};
    for (const m of metadata) {
      durationMap[m.youtubeId] = m.duration;
    }

    return videos.map(v => ({
      ...v,
      duration: durationMap[v.youtube_id] || 0,
    }));
  } catch (error) {
    console.error('YouTube API error (fetchChannelVideos):', error.message);
    if (error.code === 403) rotateApiKey();
    return [];
  }
}

// Search YouTube (used by search endpoint and discovery engine)
async function searchYouTube(query, maxResults = 10, options = {}) {
  const youtube = getYoutubeClient();
  if (!youtube) return [];

  try {
    const response = await youtube.search.list({
      part: 'snippet',
      q: query,
      type: 'video',
      safeSearch: 'strict',
      maxResults: Math.min(maxResults, 50),
      regionCode: options.regionCode || 'US',
      relevanceLanguage: options.language || 'en',
      videoDuration: options.duration || 'any', // 'short', 'medium', 'long'
      order: options.order || 'relevance',
    });

    const videoIds = (response.data.items || []).map(item => item.id.videoId).filter(Boolean);

    // Fetch full metadata for the search results
    if (videoIds.length === 0) return [];
    const metadata = await fetchVideosBatch(videoIds);

    return metadata;
  } catch (error) {
    console.error('YouTube API error (searchYouTube):', error.message);
    if (error.code === 403) rotateApiKey();
    return [];
  }
}

module.exports = {
  fetchVideoMetadata,
  fetchVideosBatch,
  fetchChannelInfo,
  fetchPlaylistVideos,
  fetchChannelVideos,
  searchYouTube,
  parseDuration,
};
