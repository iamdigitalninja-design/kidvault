const express = require('express');
const router = express.Router();
const supabase = require('../services/supabase');

// GET /remote/status — app polls this every 5 seconds
router.get('/status', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('settings')
      .select('key, value')
      .in('key', ['now_playing', 'current_mood', 'reset_timer']);

    if (error) throw error;

    const settings = {};
    (data || []).forEach((row) => {
      settings[row.key] = row.value;
    });

    res.json({
      now_playing: settings.now_playing || null,
      current_mood: settings.current_mood || 'normal',
      reset_timer: settings.reset_timer || null,
    });
  } catch (error) {
    console.error('Remote status error:', error);
    res.status(500).json({ error: 'Failed to get remote status' });
  }
});

// POST /remote/clear-now-playing — app calls after picking up now_playing
router.post('/clear-now-playing', async (req, res) => {
  try {
    const { error } = await supabase
      .from('settings')
      .upsert({ key: 'now_playing', value: null, updated_at: new Date().toISOString() });

    if (error) throw error;

    res.json({ cleared: true });
  } catch (error) {
    console.error('Clear now_playing error:', error);
    res.status(500).json({ error: 'Failed to clear now_playing' });
  }
});

module.exports = router;
