const express = require('express');
const router = express.Router();

// GET /feed — returns approved videos with weighted shuffle
// Full implementation in Phase 2
router.get('/', async (req, res) => {
  try {
    const { limit = 20, offset = 0, mood = 'normal' } = req.query;
    // Placeholder — returns empty array until Phase 2
    res.json({ videos: [] });
  } catch (error) {
    console.error('Feed error:', error);
    res.status(500).json({ error: 'Failed to fetch feed' });
  }
});

module.exports = router;
