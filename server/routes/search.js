const express = require('express');
const router = express.Router();

// GET /search?q= — search approved videos, add pending to Telegram
// Full implementation in Phase 2
router.get('/', async (req, res) => {
  try {
    const { q = '' } = req.query;
    // Placeholder — returns empty results until Phase 2
    res.json({ results: [], pending_count: 0 });
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ error: 'Failed to search' });
  }
});

module.exports = router;
