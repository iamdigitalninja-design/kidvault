const supabase = require('../services/supabase');
const { fetchVideoMetadata, fetchChannelInfo, fetchPlaylistVideos, fetchChannelVideos } = require('../services/youtube');

function registerCommands(bot) {
  // /start — Welcome message
  bot.command('start', async (ctx) => {
    await ctx.reply(
      '🎬 *KidVault Parent Bot*\n\n' +
      'Use this bot to manage your child\'s YouTube content.\n\n' +
      '📺 *Video Commands:*\n' +
      '/add <URL> — Add & approve a video\n' +
      '/block <URL> — Block a video\n' +
      '/import\\_playlist <URL> — Import playlist\n' +
      '/import\\_channel <URL> <count> — Import channel videos\n' +
      '/add\\_channel <URL> — Auto-approve a channel\n\n' +
      '📊 *Info Commands:*\n' +
      '/feed — Show current top 10 feed videos\n' +
      '/stats — Today\'s watch statistics\n' +
      '/channels — List approved channels\n' +
      '/search <query> — Preview child search results\n\n' +
      '🎨 *Mood Commands:*\n' +
      '/calm — Switch to calm mode\n' +
      '/learn — Switch to learn mode\n' +
      '/fun — Switch to fun mode\n\n' +
      '⚙️ *Settings:*\n' +
      '/schedule — View/edit schedule\n' +
      '/countries — View/edit country whitelist\n' +
      '/reset — Reset screen time timer\n' +
      '/featured <URL> — Toggle featured\n' +
      '/set\\_educational <URL> — Tag as educational\n' +
      '/set\\_reward <URL> — Tag as reward\n' +
      '/play <URL> — Remote play on child device',
      { parse_mode: 'Markdown' }
    );
  });

  // /add <URL> — Fetch metadata, add as approved
  bot.command('add', async (ctx) => {
    const args = ctx.message.text.split(' ').slice(1);
    if (args.length === 0) {
      return ctx.reply('❌ Usage: /add <YouTube URL or video ID>');
    }

    const youtubeId = extractYoutubeId(args[0]);
    if (!youtubeId) {
      return ctx.reply('❌ Invalid YouTube URL or video ID');
    }

    try {
      // Check if already exists
      const { data: existing } = await supabase
        .from('videos')
        .select('youtube_id, status')
        .eq('youtube_id', youtubeId)
        .single();

      if (existing) {
        if (existing.status === 'approved') {
          return ctx.reply('✅ This video is already approved!');
        }
        // Update to approved
        await supabase
          .from('videos')
          .update({ status: 'approved', blocked_at: null })
          .eq('youtube_id', youtubeId);
        return ctx.reply('✅ Video status updated to approved!');
      }

      // Fetch metadata from YouTube
      const metadata = await fetchVideoMetadata(youtubeId);
      if (!metadata) {
        return ctx.reply('❌ Could not fetch video metadata. Check the URL.');
      }

      // Insert as approved
      await supabase.from('videos').insert({
        youtube_id: youtubeId,
        title: metadata.title,
        channel_name: metadata.channelTitle,
        channel_id: metadata.channelId,
        channel_country: metadata.channelCountry || null,
        thumbnail_url: metadata.thumbnail,
        duration: metadata.duration,
        view_count: metadata.viewCount,
        category: 'general',
        status: 'approved',
        is_short: metadata.duration < 60,
        source: 'manual',
      });

      // Send confirmation with thumbnail
      await ctx.replyWithPhoto(metadata.thumbnail, {
        caption: `✅ *Video added & approved!*\n\n` +
          `🎬 ${escapeMarkdown(metadata.title)}\n` +
          `📺 ${escapeMarkdown(metadata.channelTitle)}\n` +
          `⏱️ ${formatDuration(metadata.duration)} · 👁️ ${formatViews(metadata.viewCount)} views`,
        parse_mode: 'Markdown',
      });
    } catch (error) {
      console.error('Add command error:', error);
      await ctx.reply(`❌ Error adding video: ${error.message}`);
    }
  });

  // /block <URL or keyword> — Block video/channel/keyword
  bot.command('block', async (ctx) => {
    const args = ctx.message.text.split(' ').slice(1);
    if (args.length === 0) {
      return ctx.reply('❌ Usage: /block <YouTube URL, video ID, or keyword>');
    }

    const input = args[0];
    const youtubeId = extractYoutubeId(input);

    if (youtubeId) {
      // Block a specific video
      const { data } = await supabase
        .from('videos')
        .select('youtube_id, title')
        .eq('youtube_id', youtubeId)
        .single();

      if (data) {
        await supabase
          .from('videos')
          .update({ status: 'blocked', blocked_at: new Date().toISOString() })
          .eq('youtube_id', youtubeId);
        return ctx.reply(`🚫 Blocked: ${data.title}`);
      } else {
        // Add as blocked even if not in DB
        await supabase.from('videos').insert({
          youtube_id: youtubeId,
          title: 'Blocked video',
          channel_name: 'Unknown',
          channel_id: 'unknown',
          thumbnail_url: `https://img.youtube.com/vi/${youtubeId}/maxresdefault.jpg`,
          status: 'blocked',
          blocked_at: new Date().toISOString(),
          source: 'manual',
        });
        return ctx.reply(`🚫 Video ${youtubeId} blocked`);
      }
    } else {
      // Block as keyword
      const { data: settings } = await supabase
        .from('settings')
        .select('value')
        .eq('key', 'keyword_blacklist')
        .single();

      const blacklist = settings?.value || [];
      const keyword = args.join(' ').toLowerCase();

      if (!blacklist.includes(keyword)) {
        blacklist.push(keyword);
        await supabase
          .from('settings')
          .upsert({ key: 'keyword_blacklist', value: blacklist, updated_at: new Date().toISOString() });
      }

      return ctx.reply(`🚫 Keyword "${keyword}" added to blacklist`);
    }
  });

  // /import_playlist <URL> — Import all videos from a playlist
  bot.command('import_playlist', async (ctx) => {
    const args = ctx.message.text.split(' ').slice(1);
    if (args.length === 0) {
      return ctx.reply('❌ Usage: /import_playlist <YouTube playlist URL>');
    }

    const playlistId = extractPlaylistId(args[0]);
    if (!playlistId) {
      return ctx.reply('❌ Invalid playlist URL');
    }

    await ctx.reply('⏳ Importing playlist... This may take a moment.');

    try {
      const videos = await fetchPlaylistVideos(playlistId);
      let added = 0;
      let skipped = 0;

      for (const video of videos) {
        const { data: existing } = await supabase
          .from('videos')
          .select('youtube_id')
          .eq('youtube_id', video.youtube_id)
          .single();

        if (existing) {
          skipped++;
          continue;
        }

        await supabase.from('videos').insert({
          youtube_id: video.youtube_id,
          title: video.title,
          channel_name: video.channelTitle,
          channel_id: video.channelId,
          thumbnail_url: video.thumbnail,
          duration: video.duration || 0,
          status: 'approved',
          is_short: (video.duration || 0) < 60,
          source: 'manual',
        });
        added++;
      }

      await ctx.reply(`✅ Playlist imported!\n📺 ${added} videos added, ${skipped} already existed`);
    } catch (error) {
      console.error('Import playlist error:', error);
      await ctx.reply(`❌ Error importing playlist: ${error.message}`);
    }
  });

  // /import_channel <URL> <count> — Import latest N videos from a channel
  bot.command('import_channel', async (ctx) => {
    const args = ctx.message.text.split(' ').slice(1);
    if (args.length === 0) {
      return ctx.reply('❌ Usage: /import_channel <channel URL> [count]');
    }

    const channelId = extractChannelId(args[0]);
    const count = parseInt(args[1]) || 50;

    if (!channelId) {
      return ctx.reply('❌ Invalid channel URL');
    }

    await ctx.reply(`⏳ Importing latest ${count} videos from channel...`);

    try {
      const videos = await fetchChannelVideos(channelId, count);
      let added = 0;
      let skipped = 0;

      for (const video of videos) {
        const { data: existing } = await supabase
          .from('videos')
          .select('youtube_id')
          .eq('youtube_id', video.youtube_id)
          .single();

        if (existing) {
          skipped++;
          continue;
        }

        await supabase.from('videos').insert({
          youtube_id: video.youtube_id,
          title: video.title,
          channel_name: video.channelTitle,
          channel_id: video.channelId || channelId,
          thumbnail_url: video.thumbnail,
          duration: video.duration || 0,
          status: 'approved',
          is_short: (video.duration || 0) < 60,
          source: 'channel_import',
        });
        added++;
      }

      await ctx.reply(`✅ Channel imported!\n📺 ${added} videos added, ${skipped} already existed`);
    } catch (error) {
      console.error('Import channel error:', error);
      await ctx.reply(`❌ Error importing channel: ${error.message}`);
    }
  });

  // /add_channel <URL> — Add channel with auto-approve
  bot.command('add_channel', async (ctx) => {
    const args = ctx.message.text.split(' ').slice(1);
    if (args.length === 0) {
      return ctx.reply('❌ Usage: /add_channel <channel URL>');
    }

    const channelId = extractChannelId(args[0]);
    if (!channelId) {
      return ctx.reply('❌ Invalid channel URL');
    }

    try {
      const info = await fetchChannelInfo(channelId);

      await supabase.from('channels').upsert({
        channel_id: channelId,
        name: info?.title || 'Unknown',
        country: info?.country || null,
        subscriber_count: info?.subscriberCount || 0,
        status: 'approved',
        auto_approve: true,
      });

      await ctx.reply(
        `✅ Channel added with auto-approve!\n\n` +
        `📺 ${info?.title || channelId}\n` +
        `🌍 ${info?.country || 'Unknown country'}\n` +
        `👥 ${formatViews(info?.subscriberCount || 0)} subscribers`
      );
    } catch (error) {
      console.error('Add channel error:', error);
      await ctx.reply(`❌ Error adding channel: ${error.message}`);
    }
  });

  // /feed — Show top 10 current feed videos
  bot.command('feed', async (ctx) => {
    try {
      const { data: videos } = await supabase
        .from('videos')
        .select('youtube_id, title, channel_name, thumbnail_url, view_count, duration, category')
        .eq('status', 'approved')
        .eq('is_short', false)
        .limit(10);

      if (!videos || videos.length === 0) {
        return ctx.reply('📭 No approved videos in the feed yet. Use /add to add some!');
      }

      let message = `📺 *Current Feed (${videos.length} videos)*\n\n`;
      for (let i = 0; i < videos.length; i++) {
        const v = videos[i];
        message += `${i + 1}. ${escapeMarkdown(v.title)}\n`;
        message += `   📺 ${escapeMarkdown(v.channel_name)} · ${formatDuration(v.duration)}\n`;
        message += `   🏷️ ${v.category}\n\n`;
      }

      await ctx.reply(message, { parse_mode: 'Markdown' });
    } catch (error) {
      console.error('Feed command error:', error);
      await ctx.reply('❌ Error fetching feed');
    }
  });

  // /stats — Today's watch statistics
  bot.command('stats', async (ctx) => {
    try {
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);

      const { data: history } = await supabase
        .from('watch_history')
        .select('youtube_id, duration_watched, completed')
        .gte('started_at', todayStart.toISOString());

      const totalWatched = history?.length || 0;
      const totalMinutes = Math.round((history || []).reduce((sum, h) => sum + (h.duration_watched || 0), 0) / 60);
      const completed = (history || []).filter(h => h.completed).length;

      // Get video count stats
      const { data: approvedVideos } = await supabase
        .from('videos')
        .select('youtube_id')
        .eq('status', 'approved');

      const { data: pendingVideos } = await supabase
        .from('videos')
        .select('youtube_id')
        .eq('status', 'pending');

      await ctx.reply(
        `📊 *Today's Stats*\n\n` +
        `⏱️ Watch time: ${totalMinutes} minutes\n` +
        `🎬 Videos watched: ${totalWatched}\n` +
        `✅ Completed: ${completed}\n\n` +
        `📺 *Library*\n` +
        `✅ Approved: ${approvedVideos?.length || 0} videos\n` +
        `⏳ Pending: ${pendingVideos?.length || 0} videos`,
        { parse_mode: 'Markdown' }
      );
    } catch (error) {
      console.error('Stats command error:', error);
      await ctx.reply('❌ Error fetching stats');
    }
  });

  // /search <query> — Preview child search results
  bot.command('search', async (ctx) => {
    const query = ctx.message.text.split(' ').slice(1).join(' ');
    if (!query) {
      return ctx.reply('❌ Usage: /search <query>');
    }

    try {
      const { data: results } = await supabase
        .from('videos')
        .select('youtube_id, title, channel_name, category')
        .eq('status', 'approved')
        .or(`title.ilike.%${query}%,channel_name.ilike.%${query}%,category.ilike.%${query}%`);

      if (!results || results.length === 0) {
        return ctx.reply(`🔍 No approved results for "${query}"`);
      }

      let message = `🔍 *Search results for "${escapeMarkdown(query)}" (${results.length})*\n\n`;
      for (const r of results.slice(0, 10)) {
        message += `• ${escapeMarkdown(r.title)}\n  📺 ${escapeMarkdown(r.channel_name)} · 🏷️ ${r.category}\n\n`;
      }

      await ctx.reply(message, { parse_mode: 'Markdown' });
    } catch (error) {
      console.error('Search command error:', error);
      await ctx.reply('❌ Error searching');
    }
  });

  // /channels — List approved/blocked channels
  bot.command('channels', async (ctx) => {
    try {
      const { data: channels } = await supabase
        .from('channels')
        .select('channel_id, name, country, status, auto_approve')
        .order('name');

      if (!channels || channels.length === 0) {
        return ctx.reply('📭 No channels added yet.');
      }

      const approved = channels.filter(c => c.status === 'approved');
      const blocked = channels.filter(c => c.status === 'blocked');

      let message = `📺 *Channels*\n\n`;
      if (approved.length > 0) {
        message += `*✅ Approved (${approved.length}):*\n`;
        for (const c of approved) {
          message += `• ${escapeMarkdown(c.name)} ${c.auto_approve ? '🔄' : ''} ${c.country || ''}\n`;
        }
        message += '\n';
      }
      if (blocked.length > 0) {
        message += `*🚫 Blocked (${blocked.length}):*\n`;
        for (const c of blocked) {
          message += `• ${escapeMarkdown(c.name)}\n`;
        }
      }

      await ctx.reply(message, { parse_mode: 'Markdown' });
    } catch (error) {
      console.error('Channels command error:', error);
      await ctx.reply('❌ Error fetching channels');
    }
  });

  // /calm, /learn, /fun — Switch feed mood
  for (const mood of ['calm', 'learn', 'fun']) {
    bot.command(mood, async (ctx) => {
      try {
        await supabase
          .from('settings')
          .upsert({ key: 'current_mood', value: mood, updated_at: new Date().toISOString() });

        const emojis = { calm: '😌', learn: '📚', fun: '🎉' };
        await ctx.reply(`${emojis[mood]} Mood switched to *${mood}*! Feed will update on next refresh.`, { parse_mode: 'Markdown' });
      } catch (error) {
        console.error('Mood command error:', error);
        await ctx.reply('❌ Error changing mood');
      }
    });
  }

  // /reset — Reset screen time timer
  bot.command('reset', async (ctx) => {
    try {
      // Set a reset flag that the app will pick up on next poll
      await supabase
        .from('settings')
        .upsert({ key: 'reset_timer', value: Date.now(), updated_at: new Date().toISOString() });

      await ctx.reply('✅ Screen time timer reset! Dimming and grayscale will restart from zero.');
    } catch (error) {
      await ctx.reply('❌ Error resetting timer');
    }
  });

  // /schedule — View schedule windows
  bot.command('schedule', async (ctx) => {
    try {
      const { data } = await supabase
        .from('settings')
        .select('value')
        .eq('key', 'schedule_windows')
        .single();

      const windows = data?.value || [];
      let message = '⏰ *Viewing Schedule*\n\n';
      if (windows.length === 0) {
        message += 'No schedule set (always available)';
      } else {
        for (const w of windows) {
          message += `• ${w.start} — ${w.end}\n`;
        }
      }

      const { data: budget } = await supabase
        .from('settings')
        .select('value')
        .eq('key', 'daily_time_budget')
        .single();

      message += `\n⏱️ Daily budget: ${budget?.value || 120} minutes`;

      await ctx.reply(message, { parse_mode: 'Markdown' });
    } catch (error) {
      console.error('Schedule command error:', error);
      await ctx.reply('❌ Error fetching schedule');
    }
  });

  // /countries — View country whitelist
  bot.command('countries', async (ctx) => {
    try {
      const { data } = await supabase
        .from('settings')
        .select('value')
        .eq('key', 'country_whitelist')
        .single();

      const countries = data?.value || [];
      await ctx.reply(`🌍 *Country Whitelist*\n\n${countries.join(', ') || 'None set'}`, { parse_mode: 'Markdown' });
    } catch (error) {
      await ctx.reply('❌ Error fetching countries');
    }
  });

  // /featured <URL> — Toggle featured status
  bot.command('featured', async (ctx) => {
    const args = ctx.message.text.split(' ').slice(1);
    if (args.length === 0) return ctx.reply('❌ Usage: /featured <YouTube URL>');

    const youtubeId = extractYoutubeId(args[0]);
    if (!youtubeId) return ctx.reply('❌ Invalid YouTube URL');

    try {
      const { data } = await supabase
        .from('videos')
        .select('youtube_id, title, is_featured')
        .eq('youtube_id', youtubeId)
        .single();

      if (!data) return ctx.reply('❌ Video not found');

      const newVal = !data.is_featured;
      await supabase.from('videos').update({ is_featured: newVal }).eq('youtube_id', youtubeId);
      await ctx.reply(`${newVal ? '⭐' : '☆'} ${data.title} — featured: ${newVal ? 'ON' : 'OFF'}`);
    } catch (error) {
      await ctx.reply('❌ Error toggling featured');
    }
  });

  // /set_educational <URL>
  bot.command('set_educational', async (ctx) => {
    const args = ctx.message.text.split(' ').slice(1);
    if (args.length === 0) return ctx.reply('❌ Usage: /set_educational <YouTube URL>');

    const youtubeId = extractYoutubeId(args[0]);
    if (!youtubeId) return ctx.reply('❌ Invalid YouTube URL');

    try {
      await supabase.from('videos').update({ is_educational: true }).eq('youtube_id', youtubeId);
      await ctx.reply('📚 Video tagged as educational!');
    } catch (error) {
      await ctx.reply('❌ Error tagging video');
    }
  });

  // /set_reward <URL>
  bot.command('set_reward', async (ctx) => {
    const args = ctx.message.text.split(' ').slice(1);
    if (args.length === 0) return ctx.reply('❌ Usage: /set_reward <YouTube URL>');

    const youtubeId = extractYoutubeId(args[0]);
    if (!youtubeId) return ctx.reply('❌ Invalid YouTube URL');

    try {
      await supabase.from('videos').update({ is_reward: true }).eq('youtube_id', youtubeId);
      await ctx.reply('🎁 Video tagged as reward content!');
    } catch (error) {
      await ctx.reply('❌ Error tagging video');
    }
  });

  // /play <URL> — Remote play on child's device
  bot.command('play', async (ctx) => {
    const args = ctx.message.text.split(' ').slice(1);
    if (args.length === 0) return ctx.reply('❌ Usage: /play <YouTube URL>');

    const youtubeId = extractYoutubeId(args[0]);
    if (!youtubeId) return ctx.reply('❌ Invalid YouTube URL');

    try {
      await supabase
        .from('settings')
        .upsert({ key: 'now_playing', value: youtubeId, updated_at: new Date().toISOString() });
      await ctx.reply(`▶️ Playing ${youtubeId} on child's device (will start on next poll)`);
    } catch (error) {
      await ctx.reply('❌ Error sending play command');
    }
  });

  // /rename <URL> <new title>
  bot.command('rename', async (ctx) => {
    const args = ctx.message.text.split(' ').slice(1);
    if (args.length < 2) return ctx.reply('❌ Usage: /rename <YouTube URL> <new title>');

    const youtubeId = extractYoutubeId(args[0]);
    if (!youtubeId) return ctx.reply('❌ Invalid YouTube URL');

    const newTitle = args.slice(1).join(' ');

    try {
      await supabase.from('videos').update({ custom_title: newTitle }).eq('youtube_id', youtubeId);
      await ctx.reply(`✏️ Custom title set: "${newTitle}"`);
    } catch (error) {
      await ctx.reply('❌ Error renaming video');
    }
  });

  // /approve_all — Bulk approve pending suggestions
  bot.command('approve_all', async (ctx) => {
    try {
      const { data: pending } = await supabase
        .from('daily_suggestions')
        .select('youtube_id, title, channel_name, thumbnail_url')
        .eq('status', 'pending');

      if (!pending || pending.length === 0) {
        return ctx.reply('✅ No pending suggestions to approve');
      }

      for (const s of pending) {
        // Add to videos as approved
        await supabase.from('videos').upsert({
          youtube_id: s.youtube_id,
          title: s.title,
          channel_name: s.channel_name,
          channel_id: 'discovery',
          thumbnail_url: s.thumbnail_url,
          status: 'approved',
          source: 'discovery',
        });

        // Update suggestion status
        await supabase
          .from('daily_suggestions')
          .update({ status: 'approved' })
          .eq('youtube_id', s.youtube_id);
      }

      await ctx.reply(`✅ Approved all ${pending.length} pending suggestions!`);
    } catch (error) {
      await ctx.reply('❌ Error approving suggestions');
    }
  });

  // /block_all — Bulk block pending suggestions
  bot.command('block_all', async (ctx) => {
    try {
      const { data: pending } = await supabase
        .from('daily_suggestions')
        .select('youtube_id')
        .eq('status', 'pending');

      if (!pending || pending.length === 0) {
        return ctx.reply('✅ No pending suggestions to block');
      }

      for (const s of pending) {
        await supabase
          .from('daily_suggestions')
          .update({ status: 'blocked' })
          .eq('youtube_id', s.youtube_id);
      }

      await ctx.reply(`🚫 Blocked all ${pending.length} pending suggestions`);
    } catch (error) {
      await ctx.reply('❌ Error blocking suggestions');
    }
  });

  // Handle photo messages (custom thumbnail upload)
  bot.on('message:photo', async (ctx) => {
    const caption = ctx.message.caption;
    if (!caption) return ctx.reply('💡 Send a photo with a YouTube URL as caption to set a custom thumbnail');

    const youtubeId = extractYoutubeId(caption);
    if (!youtubeId) return ctx.reply('❌ Caption must contain a valid YouTube URL');

    try {
      // Get the largest photo
      const photos = ctx.message.photo;
      const largest = photos[photos.length - 1];
      const file = await ctx.api.getFile(largest.file_id);
      const fileUrl = `https://api.telegram.org/file/bot${process.env.TELEGRAM_BOT_TOKEN}/${file.file_path}`;

      await supabase.from('videos').update({ custom_thumb: fileUrl }).eq('youtube_id', youtubeId);
      await ctx.reply(`🖼️ Custom thumbnail set for ${youtubeId}`);
    } catch (error) {
      await ctx.reply('❌ Error setting custom thumbnail');
    }
  });
}

// --- Helpers ---

function extractYoutubeId(input) {
  if (!input) return null;

  // Direct video ID (11 chars)
  if (/^[\w-]{11}$/.test(input)) return input;

  // Various YouTube URL formats
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([\w-]{11})/,
    /youtube\.com\/watch\?.*v=([\w-]{11})/,
  ];

  for (const pattern of patterns) {
    const match = input.match(pattern);
    if (match) return match[1];
  }

  return null;
}

function extractPlaylistId(input) {
  if (!input) return null;
  const match = input.match(/[?&]list=([\w-]+)/);
  return match ? match[1] : null;
}

function extractChannelId(input) {
  if (!input) return null;

  // Direct channel ID
  if (/^UC[\w-]{22}$/.test(input)) return input;

  // YouTube channel URL formats
  const patterns = [
    /youtube\.com\/channel\/(UC[\w-]{22})/,
    /youtube\.com\/@([\w.-]+)/,
    /youtube\.com\/c\/([\w.-]+)/,
  ];

  for (const pattern of patterns) {
    const match = input.match(pattern);
    if (match) return match[1];
  }

  return null;
}

function escapeMarkdown(text) {
  if (!text) return '';
  return text.replace(/([_*[\]()~`>#+\-=|{}.!])/g, '\\$1');
}

function formatDuration(seconds) {
  if (!seconds) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function formatViews(count) {
  if (!count) return '0';
  if (count >= 1000000000) return `${(count / 1000000000).toFixed(1)}B`;
  if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
  if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
  return String(count);
}

module.exports = { registerCommands, extractYoutubeId, extractPlaylistId, extractChannelId };
