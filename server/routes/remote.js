const express = require('express');
const router = express.Router();
const supabase = require('../services/supabase');

// GET /remote/status — app polls this every 5 seconds
router.get('/status', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('settings')
      .select('key, value')
      .in('key', ['now_playing', 'current_mood']);

    if (error) throw error;

    const settings = {};
    (data || []).forEach((row) => {
      settings[row.key] = row.value;
    });

    res.json({
      now_playing: settings.now_playing || null,
      current_mood: settings.current_mood || 'normal',
    });
  } catch (error) {
    console.error('Remote status error:', error);
    res.status(500).json({ error: 'Failed to get remote status' });
  }
});

module.exports = router;
