const supabase = require('./supabase');

// Get recent watch history categories from last 24 hours
async function getRecentCategories() {
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { data } = await supabase
    .from('watch_history')
    .select('youtube_id')
    .gte('started_at', oneDayAgo);

  if (!data || data.length === 0) return [];

  const youtubeIds = data.map(w => w.youtube_id);
  const { data: videos } = await supabase
    .from('videos')
    .select('category')
    .in('youtube_id', youtubeIds);

  return videos ? videos.map(v => v.category) : [];
}

// Get today's watch count for a specific video
async function getTodayWatchCount(youtubeId) {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const { count } = await supabase
    .from('watch_history')
    .select('*', { count: 'exact', head: true })
    .eq('youtube_id', youtubeId)
    .gte('started_at', todayStart.toISOString());

  return count || 0;
}

// Calculate weight for a video based on PRD §7 algorithm
function calculateWeight(video, recentCategories, mood, todayCount) {
  let weight = 1.0;

  // Freshness: unwatched videos get boosted
  if (video.watch_count === 0) weight += 4.0;

  // Relevance: same category as recently watched
  if (recentCategories.includes(video.category)) weight += 3.0;

  // Featured: parent-boosted content
  if (video.is_featured) weight += 2.0;

  // Staleness: reduce weight for heavily watched videos
  if (video.watch_count > 10) weight *= 0.5;

  // Repeat penalty: watched 3+ times today
  if (todayCount >= 3) weight *= 0.2;

  // Mood adjustments
  if (mood === 'calm' && ['nature', 'story', 'lullaby'].includes(video.category)) weight *= 3.0;
  if (mood === 'learn' && video.is_educational) weight *= 3.0;
  if (mood === 'calm' && ['action', 'fast-paced'].includes(video.category)) weight *= 0.1;

  return weight;
}

// Weighted random selection without replacement
function weightedShuffle(videos, weights, limit) {
  const selected = [];
  const remaining = videos.map((v, i) => ({ video: v, weight: weights[i] }));

  while (selected.length < limit && remaining.length > 0) {
    const totalWeight = remaining.reduce((sum, r) => sum + r.weight, 0);
    if (totalWeight === 0) break;

    let random = Math.random() * totalWeight;
    let chosenIndex = 0;

    for (let i = 0; i < remaining.length; i++) {
      random -= remaining[i].weight;
      if (random <= 0) {
        chosenIndex = i;
        break;
      }
    }

    selected.push(remaining[chosenIndex].video);
    remaining.splice(chosenIndex, 1);
  }

  return selected;
}

module.exports = {
  calculateWeight,
  weightedShuffle,
  getRecentCategories,
  getTodayWatchCount,
};
