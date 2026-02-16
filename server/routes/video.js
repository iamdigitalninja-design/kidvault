const express = require('express');
const router = express.Router();
const supabase = require('../services/supabase');

// GET /video/:youtube_id — full video details
router.get('/:youtube_id', async (req, res) => {
  try {
    const { youtube_id } = req.params;

    const { data, error } = await supabase
      .from('videos')
      .select('*')
      .eq('youtube_id', youtube_id)
      .eq('status', 'approved')
      .single();

    if (error || !data) {
      return res.status(404).json({ error: 'Video not found' });
    }

    res.json(data);
  } catch (error) {
    console.error('Video fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch video' });
  }
});

// POST /video/watch — log watch session
router.post('/watch', async (req, res) => {
  try {
    const { youtube_id, duration_watched = 0, completed = false } = req.body;

    if (!youtube_id) {
      return res.status(400).json({ error: 'youtube_id is required' });
    }

    // Find the video
    const { data: video } = await supabase
      .from('videos')
      .select('id, watch_count, duration')
      .eq('youtube_id', youtube_id)
      .single();

    // Log watch history
    await supabase.from('watch_history').insert({
      video_id: video?.id || null,
      youtube_id,
      duration_watched,
      completed: completed || (video && duration_watched >= video.duration * 0.8),
    });

    // Update video watch_count and last_watched
    if (video) {
      await supabase
        .from('videos')
        .update({
          watch_count: (video.watch_count || 0) + 1,
          last_watched: new Date().toISOString(),
        })
        .eq('youtube_id', youtube_id);
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Watch log error:', error);
    res.status(500).json({ error: 'Failed to log watch' });
  }
});

module.exports = router;
