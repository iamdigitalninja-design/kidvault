const express = require('express');
const router = express.Router();

// GET /remote/status — app polls this every 5 seconds
// Full implementation in Phase 2
router.get('/status', async (req, res) => {
  try {
    // Placeholder until Phase 2
    res.json({ now_playing: null, current_mood: 'normal' });
  } catch (error) {
    console.error('Remote status error:', error);
    res.status(500).json({ error: 'Failed to get remote status' });
  }
});

module.exports = router;
