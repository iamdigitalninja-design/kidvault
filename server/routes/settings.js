const express = require('express');
const router = express.Router();

// GET /settings — all settings as key-value object
// Full implementation in Phase 2
router.get('/', async (req, res) => {
  try {
    // Placeholder defaults until Phase 2
    res.json({
      parent_pin: '1234',
      daily_time_budget: 120,
      current_mood: 'normal',
    });
  } catch (error) {
    console.error('Settings fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch settings' });
  }
});

// PUT /settings/:key — update a setting (requires x-parent-pin header)
// Full implementation in Phase 2
router.put('/:key', async (req, res) => {
  try {
    const pin = req.headers['x-parent-pin'];
    if (!pin || pin !== (process.env.PARENT_PIN || '1234')) {
      return res.status(401).json({ error: 'Invalid PIN' });
    }
    const { key } = req.params;
    const { value } = req.body;
    // Placeholder until Phase 2
    res.json({ key, value, updated: true });
  } catch (error) {
    console.error('Settings update error:', error);
    res.status(500).json({ error: 'Failed to update setting' });
  }
});

module.exports = router;
