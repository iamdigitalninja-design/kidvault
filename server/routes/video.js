const express = require('express');
const router = express.Router();

// GET /video/:youtube_id — full video details
// Full implementation in Phase 2
router.get('/:youtube_id', async (req, res) => {
  try {
    const { youtube_id } = req.params;
    // Placeholder until Phase 2
    res.json({ youtube_id, title: '', channel_name: '', thumbnail_url: '' });
  } catch (error) {
    console.error('Video fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch video' });
  }
});

// POST /video/watch — log watch session
// Full implementation in Phase 2
router.post('/watch', async (req, res) => {
  try {
    const { youtube_id, duration_watched, completed } = req.body;
    // Placeholder until Phase 2
    res.json({ success: true });
  } catch (error) {
    console.error('Watch log error:', error);
    res.status(500).json({ error: 'Failed to log watch' });
  }
});

module.exports = router;
