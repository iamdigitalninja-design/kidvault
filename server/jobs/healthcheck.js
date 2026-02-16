const cron = require('node-cron');
const supabase = require('../services/supabase');
const { fetchVideoMetadata } = require('../services/youtube');

// Check if approved videos are still available on YouTube
async function runHealthcheck(bot) {
  console.log('[Healthcheck] Starting daily video availability check...');

  try {
    // Get all approved videos
    const { data: videos, error } = await supabase
      .from('videos')
      .select('id, youtube_id, title')
      .eq('status', 'approved');

    if (error || !videos || videos.length === 0) {
      console.log('[Healthcheck] No approved videos to check.');
      return { checked: 0, unavailable: 0 };
    }

    const unavailable = [];

    // Check in batches of 10 to avoid API overload
    for (let i = 0; i < videos.length; i += 10) {
      const batch = videos.slice(i, i + 10);

      for (const video of batch) {
        try {
          const metadata = await fetchVideoMetadata(video.youtube_id);

          if (!metadata) {
            // Video no longer available
            unavailable.push(video);

            // Mark as blocked
            await supabase
              .from('videos')
              .update({ status: 'blocked', blocked_at: new Date().toISOString() })
              .eq('id', video.id);
          }
        } catch (err) {
          console.warn(`[Healthcheck] Error checking ${video.youtube_id}:`, err.message);
        }
      }

      // Small delay between batches to respect API rate limits
      if (i + 10 < videos.length) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    console.log(`[Healthcheck] Checked ${videos.length} videos, ${unavailable.length} unavailable.`);

    // Notify parent if any videos were removed
    if (unavailable.length > 0 && bot) {
      const parentId = process.env.TELEGRAM_PARENT_ID;
      if (parentId) {
        const removedList = unavailable
          .map(v => `• ${v.title}`)
          .join('\n');

        await bot.api.sendMessage(
          parentId,
          `⚠️ *Healthcheck Report*\n\n${unavailable.length} video(s) are no longer available on YouTube and have been removed:\n\n${removedList}`,
          { parse_mode: 'Markdown' }
        );
      }
    }

    return { checked: videos.length, unavailable: unavailable.length };
  } catch (error) {
    console.error('[Healthcheck] Error:', error.message);
    return { checked: 0, unavailable: 0, error: error.message };
  }
}

// Schedule healthcheck (daily at 4:00 AM, after discovery)
function scheduleHealthcheck(bot) {
  cron.schedule('0 4 * * *', () => {
    runHealthcheck(bot);
  }, { timezone: 'Asia/Kolkata' });

  console.log('[Healthcheck] Scheduled daily at 04:00 AM IST');
}

module.exports = { runHealthcheck, scheduleHealthcheck };
