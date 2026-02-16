const express = require('express');
const router = express.Router();
const supabase = require('../services/supabase');

// GET /search?q= — search approved videos
router.get('/', async (req, res) => {
  try {
    const { q } = req.query;

    if (!q || q.trim() === '') {
      return res.status(400).json({ error: 'Search query (q) is required' });
    }

    const query = q.trim().toLowerCase();

    // Search approved videos (fuzzy match title, channel_name, category)
    const { data: approved, error } = await supabase
      .from('videos')
      .select('youtube_id, title, channel_name, thumbnail_url, custom_thumb, custom_title, duration, view_count, category, is_short')
      .eq('status', 'approved')
      .or(`title.ilike.%${query}%,channel_name.ilike.%${query}%,category.ilike.%${query}%`);

    if (error) throw error;

    // Log the search query
    await supabase.from('search_queries').insert({
      query_text: query,
      results_approved: approved ? approved.length : 0,
      results_pending: 0,
      source: 'typed',
    });

    res.json({
      results: approved || [],
      pending_count: 0,
    });
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ error: 'Failed to search' });
  }
});

module.exports = router;
