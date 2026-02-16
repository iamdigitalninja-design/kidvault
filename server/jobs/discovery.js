const cron = require('node-cron');
const supabase = require('../services/supabase');
const { searchYouTube, fetchChannelInfo, fetchVideosBatch } = require('../services/youtube');

// Search query templates per category (PRD §8)
const DISCOVERY_QUERIES = {
  nursery: ['nursery rhymes for kids', 'baby songs english', 'toddler music'],
  animals: ['animals for kids', 'animal sounds for toddlers', 'cute animals babies'],
  alphabet: ['ABC songs for kids', 'learn letters toddler', 'phonics for children'],
  numbers: ['counting for kids', '123 songs toddler', 'learn numbers preschool'],
  colors: ['learn colors for kids', 'color songs toddler', 'rainbow colors children'],
  stories: ['bedtime stories for kids', 'fairy tales toddler', 'short stories children'],
  vehicles: ['trucks for kids', 'cars for toddlers', 'vehicles children'],
  nature: ['nature for kids', 'ocean animals children', 'garden for toddlers'],
  general: ['kids videos', 'toddler cartoons safe', 'preschool shows'],
};

// Pick 1 random query per category for variety
function getDiscoveryQuery(category) {
  const queries = DISCOVERY_QUERIES[category] || DISCOVERY_QUERIES.general;
  return queries[Math.floor(Math.random() * queries.length)];
}

// Build child's interest profile from recent watch history
async function buildChildProfile() {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const { data: history, error } = await supabase
    .from('watch_history')
    .select('youtube_id')
    .gte('started_at', sevenDaysAgo);

  if (error || !history || history.length === 0) {
    return {
      topCategories: ['general', 'nursery', 'animals'],
      watchedChannels: [],
      totalWatched: 0,
    };
  }

  // Get video details for the watched videos
  const youtubeIds = [...new Set(history.map(h => h.youtube_id))];
  const { data: videos } = await supabase
    .from('videos')
    .select('youtube_id, category, channel_id')
    .in('youtube_id', youtubeIds);

  if (!videos || videos.length === 0) {
    return {
      topCategories: ['general', 'nursery', 'animals'],
      watchedChannels: [],
      totalWatched: history.length,
    };
  }

  // Count categories
  const categoryCounts = {};
  const channels = new Set();
  for (const v of videos) {
    categoryCounts[v.category] = (categoryCounts[v.category] || 0) + 1;
    if (v.channel_id) channels.add(v.channel_id);
  }

  // Sort by count, take top 5
  const topCategories = Object.entries(categoryCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([cat]) => cat);

  // Ensure at least 3 categories
  const defaults = ['general', 'nursery', 'animals'];
  while (topCategories.length < 3) {
    const next = defaults.find(d => !topCategories.includes(d));
    if (next) topCategories.push(next);
    else break;
  }

  return {
    topCategories,
    watchedChannels: [...channels],
    totalWatched: history.length,
  };
}

// Calculate relevance score for a discovered video (PRD §8)
function calculateRelevance(video, childProfile) {
  let score = 0;

  // Channel familiarity: child has watched other videos from this channel
  if (childProfile.watchedChannels.includes(video.channelId)) score += 2.0;

  // Duration sweet spot: 2–10 minutes preferred for toddlers
  if (video.duration >= 120 && video.duration <= 600) score += 1.5;
  if (video.duration > 1800) score -= 1.0;

  // View count: popular videos are more likely quality
  if (video.viewCount > 1000000) score += 1.0;
  if (video.viewCount > 10000000) score += 0.5;

  // Recency: prefer videos from last 2 years
  if (video.publishedAt) {
    const ageInDays = (Date.now() - new Date(video.publishedAt)) / (1000 * 60 * 60 * 24);
    if (ageInDays < 365) score += 1.0;
    if (ageInDays < 90) score += 0.5;
  }

  return score;
}

// Check if channel is in country whitelist
async function isChannelAllowed(channelId, countryWhitelist) {
  // Check cache in channels table first
  const { data: cached } = await supabase
    .from('channels')
    .select('country, status')
    .eq('channel_id', channelId)
    .single();

  if (cached?.status === 'blocked') return false;
  if (cached?.country) return countryWhitelist.includes(cached.country);

  // Fetch from YouTube API
  const channelInfo = await fetchChannelInfo(channelId);
  if (!channelInfo) return false;

  const country = channelInfo.country || null;

  // Cache in database
  await supabase.from('channels').upsert({
    channel_id: channelId,
    name: channelInfo.title,
    country,
    subscriber_count: channelInfo.subscriberCount,
    status: country && countryWhitelist.includes(country) ? 'pending' : 'blocked',
  }, { onConflict: 'channel_id' });

  // No country = goes to pending for manual review (blocked for now)
  if (!country) return false;
  return countryWhitelist.includes(country);
}

// Check if text contains blacklisted keywords
function containsBlacklistedWords(text, blacklist) {
  const lower = text.toLowerCase();
  return blacklist.some(word => lower.includes(word.toLowerCase()));
}

// Main discovery function
async function runDiscovery(bot) {
  console.log('[Discovery] Starting daily discovery run...');

  try {
    // 1. Build child profile
    const profile = await buildChildProfile();
    console.log(`[Discovery] Profile: top categories = ${profile.topCategories.join(', ')}, watched ${profile.totalWatched} videos`);

    // 2. Load settings
    const { data: settingsData } = await supabase
      .from('settings')
      .select('key, value');

    const settings = {};
    for (const s of settingsData || []) {
      settings[s.key] = s.value;
    }

    const countryWhitelist = settings.country_whitelist || ['IN', 'US', 'GB', 'AU'];
    const keywordBlacklist = settings.keyword_blacklist || ['elsagate', 'scary', 'horror', 'prank', 'mukbang'];

    // 3. Get existing youtube_ids to skip duplicates
    const { data: existingVideos } = await supabase
      .from('videos')
      .select('youtube_id');
    const existingIds = new Set((existingVideos || []).map(v => v.youtube_id));

    // Also skip videos already in daily_suggestions
    const { data: existingSuggestions } = await supabase
      .from('daily_suggestions')
      .select('youtube_id');
    const existingSuggestionIds = new Set((existingSuggestions || []).map(s => s.youtube_id));

    // 4. Search for each top category (5 searches = 500 API units)
    const allSuggestions = [];

    for (const category of profile.topCategories.slice(0, 5)) {
      const query = getDiscoveryQuery(category);
      console.log(`[Discovery] Searching: "${query}" for category: ${category}`);

      const results = await searchYouTube(query, 10, {
        regionCode: countryWhitelist[0] || 'US',
      });

      for (const video of results) {
        // Skip if already known
        if (existingIds.has(video.youtubeId)) continue;
        if (existingSuggestionIds.has(video.youtubeId)) continue;

        // Skip if title contains blacklisted words
        if (containsBlacklistedWords(video.title, keywordBlacklist)) continue;

        // Check channel country
        const allowed = await isChannelAllowed(video.channelId, countryWhitelist);
        if (!allowed) continue;

        // Calculate relevance score
        const relevanceScore = calculateRelevance(video, profile);

        allSuggestions.push({
          youtube_id: video.youtubeId,
          title: video.title,
          channel_name: video.channelTitle,
          channel_country: null,
          thumbnail_url: video.thumbnail,
          relevance_score: relevanceScore,
          status: 'pending',
        });
      }
    }

    // 5. Sort by relevance and take top 10
    allSuggestions.sort((a, b) => b.relevance_score - a.relevance_score);
    const topSuggestions = allSuggestions.slice(0, 10);

    if (topSuggestions.length === 0) {
      console.log('[Discovery] No new suggestions found.');
      return { suggestionsCreated: 0 };
    }

    // 6. Insert into daily_suggestions
    const { error: insertError } = await supabase
      .from('daily_suggestions')
      .insert(topSuggestions);

    if (insertError) {
      console.error('[Discovery] Insert error:', insertError.message);
    }

    console.log(`[Discovery] Created ${topSuggestions.length} suggestions.`);

    // 7. Send to parent via Telegram (batches of 5)
    if (bot) {
      await notifyParent(bot, topSuggestions);
    }

    return { suggestionsCreated: topSuggestions.length };
  } catch (error) {
    console.error('[Discovery] Error:', error.message);
    return { suggestionsCreated: 0, error: error.message };
  }
}

// Send suggestions to parent via Telegram in batches
async function notifyParent(bot, suggestions) {
  const parentId = process.env.TELEGRAM_PARENT_ID;
  if (!parentId) {
    console.warn('[Discovery] No TELEGRAM_PARENT_ID set, skipping notification.');
    return;
  }

  try {
    const batches = [];
    for (let i = 0; i < suggestions.length; i += 5) {
      batches.push(suggestions.slice(i, i + 5));
    }

    for (let batchIdx = 0; batchIdx < batches.length; batchIdx++) {
      const batch = batches[batchIdx];
      const batchNum = batchIdx + 1;
      const totalBatches = batches.length;

      await bot.api.sendMessage(
        parentId,
        `📺 *Daily Discovery* (Batch ${batchNum}/${totalBatches} — ${suggestions.length} total)\n`,
        { parse_mode: 'Markdown' }
      );

      for (const suggestion of batch) {
        const duration = formatDuration(suggestion.duration || 0);
        const caption =
          `🎬 *${escapeMarkdown(suggestion.title)}*\n` +
          `📺 ${escapeMarkdown(suggestion.channel_name)} · Score: ${suggestion.relevance_score.toFixed(1)}\n` +
          `🔗 https://youtube.com/watch?v=${suggestion.youtube_id}`;

        try {
          await bot.api.sendPhoto(parentId, suggestion.thumbnail_url, {
            caption,
            parse_mode: 'Markdown',
            reply_markup: {
              inline_keyboard: [[
                { text: '✅ Approve', callback_data: `approve:${suggestion.youtube_id}` },
                { text: '❌ Block', callback_data: `block:${suggestion.youtube_id}` },
              ]],
            },
          });
        } catch (photoError) {
          // Fallback to text message if photo fails
          await bot.api.sendMessage(parentId, caption, {
            parse_mode: 'Markdown',
            reply_markup: {
              inline_keyboard: [[
                { text: '✅ Approve', callback_data: `approve:${suggestion.youtube_id}` },
                { text: '❌ Block', callback_data: `block:${suggestion.youtube_id}` },
              ]],
            },
          });
        }
      }
    }
  } catch (error) {
    console.error('[Discovery] Telegram notification error:', error.message);
  }
}

function formatDuration(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function escapeMarkdown(text) {
  if (!text) return '';
  return text.replace(/[_*[\]()~`>#+=|{}.!-]/g, '\\$&');
}

// Schedule the cron job (daily at 3:00 AM)
function scheduleDiscovery(bot) {
  cron.schedule('0 3 * * *', () => {
    runDiscovery(bot);
  }, { timezone: 'Asia/Kolkata' });

  console.log('[Discovery] Scheduled daily at 03:00 AM IST');
}

module.exports = { runDiscovery, scheduleDiscovery, buildChildProfile, calculateRelevance, containsBlacklistedWords, DISCOVERY_QUERIES };
