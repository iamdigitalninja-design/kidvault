const express = require('express');
const router = express.Router();
const supabase = require('../services/supabase');

// GET /settings — all settings as key-value object
router.get('/', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('settings')
      .select('key, value');

    if (error) throw error;

    // Convert array of {key, value} to flat object
    const settings = {};
    (data || []).forEach((row) => {
      settings[row.key] = row.value;
    });

    res.json(settings);
  } catch (error) {
    console.error('Settings fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch settings' });
  }
});

// PUT /settings/:key — update a setting (requires x-parent-pin header)
router.put('/:key', async (req, res) => {
  try {
    const pin = req.headers['x-parent-pin'];

    // Validate PIN against database
    const { data: pinRow } = await supabase
      .from('settings')
      .select('value')
      .eq('key', 'parent_pin')
      .single();

    const correctPin = pinRow?.value || '1234';

    if (!pin || pin !== String(correctPin)) {
      return res.status(401).json({ error: 'Invalid PIN' });
    }

    const { key } = req.params;
    const { value } = req.body;

    if (value === undefined) {
      return res.status(400).json({ error: 'value is required' });
    }

    const { error } = await supabase
      .from('settings')
      .upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: 'key' });

    if (error) throw error;

    res.json({ key, value, updated: true });
  } catch (error) {
    console.error('Settings update error:', error);
    res.status(500).json({ error: 'Failed to update setting' });
  }
});

module.exports = router;
