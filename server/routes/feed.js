const express = require('express');
const router = express.Router();
const supabase = require('../services/supabase');
const { calculateWeight, weightedShuffle, getRecentCategories, getTodayWatchCount } = require('../services/scoring');

// GET /feed — returns approved videos with weighted shuffle
router.get('/', async (req, res) => {
  try {
    const { limit = 20, offset = 0, mood = 'normal', type = 'regular' } = req.query;
    const parsedLimit = Math.min(Number(limit), 50);

    // Fetch approved videos — shorts or regular based on type param
    const isShort = type === 'shorts';
    const { data: videos, error } = await supabase
      .from('videos')
      .select('youtube_id, title, channel_name, thumbnail_url, custom_thumb, custom_title, duration, view_count, category, is_short, is_featured, is_educational, is_reward, watch_count')
      .eq('status', 'approved')
      .eq('is_short', isShort);

    if (error) throw error;
    if (!videos || videos.length === 0) {
      return res.json({ videos: [] });
    }

    // Get recent categories for relevance scoring
    const recentCategories = await getRecentCategories();

    // Calculate weights for each video
    const weights = await Promise.all(
      videos.map(async (video) => {
        const todayCount = await getTodayWatchCount(video.youtube_id);
        return calculateWeight(video, recentCategories, mood, todayCount);
      })
    );

    // Weighted random selection
    const selected = weightedShuffle(videos, weights, parsedLimit);

    res.json({ videos: selected });
  } catch (error) {
    console.error('Feed error:', error);
    res.status(500).json({ error: 'Failed to fetch feed' });
  }
});

module.exports = router;
