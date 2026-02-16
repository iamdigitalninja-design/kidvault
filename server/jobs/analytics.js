const cron = require('node-cron');
const supabase = require('../services/supabase');

// Generate weekly analytics and send to parent
async function runAnalytics(bot) {
  console.log('[Analytics] Generating weekly report...');

  try {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

    // 1. Watch history stats
    const { data: watchHistory } = await supabase
      .from('watch_history')
      .select('youtube_id, duration_watched, completed, started_at')
      .gte('started_at', sevenDaysAgo);

    const totalWatched = watchHistory?.length || 0;
    const totalMinutes = Math.round(
      (watchHistory || []).reduce((sum, w) => sum + (w.duration_watched || 0), 0) / 60
    );
    const completedCount = (watchHistory || []).filter(w => w.completed).length;

    // 2. Top watched videos
    const videoCounts = {};
    for (const w of watchHistory || []) {
      videoCounts[w.youtube_id] = (videoCounts[w.youtube_id] || 0) + 1;
    }
    const topVideoIds = Object.entries(videoCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([id, count]) => ({ youtube_id: id, count }));

    // Get video titles
    const ids = topVideoIds.map(v => v.youtube_id);
    let topVideos = topVideoIds;
    if (ids.length > 0) {
      const { data: videoData } = await supabase
        .from('videos')
        .select('youtube_id, title, category')
        .in('youtube_id', ids);

      const videoMap = {};
      for (const v of videoData || []) {
        videoMap[v.youtube_id] = v;
      }

      topVideos = topVideoIds.map(v => ({
        ...v,
        title: videoMap[v.youtube_id]?.title || v.youtube_id,
        category: videoMap[v.youtube_id]?.category || 'unknown',
      }));
    }

    // 3. Category breakdown
    const categoryCounts = {};
    if (ids.length > 0) {
      const { data: allWatchedVideos } = await supabase
        .from('videos')
        .select('youtube_id, category')
        .in('youtube_id', [...new Set((watchHistory || []).map(w => w.youtube_id))]);

      for (const w of watchHistory || []) {
        const video = (allWatchedVideos || []).find(v => v.youtube_id === w.youtube_id);
        const cat = video?.category || 'unknown';
        categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
      }
    }

    const topCategories = Object.entries(categoryCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    // 4. Search queries this week
    const { data: searches } = await supabase
      .from('search_queries')
      .select('query_text, source')
      .gte('searched_at', sevenDaysAgo);

    const totalSearches = searches?.length || 0;
    const voiceSearches = (searches || []).filter(s => s.source === 'voice').length;

    // 5. Library stats
    const { count: approvedCount } = await supabase
      .from('videos')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'approved');

    const { count: pendingCount } = await supabase
      .from('videos')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'pending');

    // 6. Daily average
    const dailyAvgMinutes = totalWatched > 0 ? Math.round(totalMinutes / 7) : 0;

    const report = {
      totalWatched,
      totalMinutes,
      completedCount,
      dailyAvgMinutes,
      topVideos,
      topCategories,
      totalSearches,
      voiceSearches,
      approvedCount: approvedCount || 0,
      pendingCount: pendingCount || 0,
    };

    console.log(`[Analytics] Report: ${totalWatched} views, ${totalMinutes} min, ${totalSearches} searches`);

    // 7. Send to parent via Telegram
    if (bot) {
      await sendWeeklyReport(bot, report);
    }

    return report;
  } catch (error) {
    console.error('[Analytics] Error:', error.message);
    return { error: error.message };
  }
}

// Format and send the weekly report
async function sendWeeklyReport(bot, report) {
  const parentId = process.env.TELEGRAM_PARENT_ID;
  if (!parentId) return;

  try {
    const topVideosList = report.topVideos
      .map((v, i) => `${i + 1}. ${v.title} (${v.count}×)`)
      .join('\n');

    const categoryList = report.topCategories
      .map(([cat, count]) => `• ${cat}: ${count} views`)
      .join('\n');

    const message =
      `📊 *Weekly Report*\n\n` +
      `⏱️ *Screen Time*\n` +
      `• Total: ${report.totalMinutes} minutes\n` +
      `• Daily average: ${report.dailyAvgMinutes} min/day\n` +
      `• Videos watched: ${report.totalWatched}\n` +
      `• Completed: ${report.completedCount}\n\n` +
      `🏆 *Top Videos*\n${topVideosList || 'None this week'}\n\n` +
      `🏷️ *Categories*\n${categoryList || 'None this week'}\n\n` +
      `🔍 *Searches*\n` +
      `• Total: ${report.totalSearches}\n` +
      `• Voice: ${report.voiceSearches}\n\n` +
      `📚 *Library*\n` +
      `• Approved: ${report.approvedCount}\n` +
      `• Pending: ${report.pendingCount}`;

    await bot.api.sendMessage(parentId, message, { parse_mode: 'Markdown' });
  } catch (error) {
    console.error('[Analytics] Telegram send error:', error.message);
  }
}

// Schedule analytics (every Sunday at 9:00 AM)
function scheduleAnalytics(bot) {
  cron.schedule('0 9 * * 0', () => {
    runAnalytics(bot);
  }, { timezone: 'Asia/Kolkata' });

  console.log('[Analytics] Scheduled weekly on Sundays at 09:00 AM IST');
}

module.exports = { runAnalytics, scheduleAnalytics };
