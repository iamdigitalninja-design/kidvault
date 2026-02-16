const supabase = require('../services/supabase');

function registerCallbacks(bot) {
  // Handle inline keyboard button presses
  // Callback data format: "approve:<youtube_id>" or "block:<youtube_id>"
  bot.on('callback_query:data', async (ctx) => {
    const data = ctx.callbackQuery.data;

    if (data.startsWith('approve:')) {
      const youtubeId = data.replace('approve:', '');
      await handleApprove(ctx, youtubeId);
    } else if (data.startsWith('block:')) {
      const youtubeId = data.replace('block:', '');
      await handleBlock(ctx, youtubeId);
    }
  });
}

async function handleApprove(ctx, youtubeId) {
  try {
    // Get suggestion details
    const { data: suggestion } = await supabase
      .from('daily_suggestions')
      .select('*')
      .eq('youtube_id', youtubeId)
      .single();

    if (suggestion) {
      // Add to videos as approved
      await supabase.from('videos').upsert({
        youtube_id: youtubeId,
        title: suggestion.title,
        channel_name: suggestion.channel_name,
        channel_id: 'discovery',
        thumbnail_url: suggestion.thumbnail_url,
        status: 'approved',
        source: 'discovery',
      });

      // Update suggestion status
      await supabase
        .from('daily_suggestions')
        .update({ status: 'approved' })
        .eq('youtube_id', youtubeId);
    } else {
      // Direct approve from videos table
      await supabase
        .from('videos')
        .update({ status: 'approved', blocked_at: null })
        .eq('youtube_id', youtubeId);
    }

    await ctx.answerCallbackQuery({ text: '✅ Approved!' });

    // Update the message to show approval
    try {
      const originalText = ctx.callbackQuery.message?.caption || '';
      await ctx.editMessageCaption({
        caption: originalText + '\n\n✅ *APPROVED*',
        parse_mode: 'Markdown',
      });
    } catch (e) {
      // Message might not be editable, that's fine
    }
  } catch (error) {
    console.error('Approve callback error:', error);
    await ctx.answerCallbackQuery({ text: '❌ Error approving' });
  }
}

async function handleBlock(ctx, youtubeId) {
  try {
    // Update suggestion status
    await supabase
      .from('daily_suggestions')
      .update({ status: 'blocked' })
      .eq('youtube_id', youtubeId);

    // Block in videos table too
    await supabase
      .from('videos')
      .update({ status: 'blocked', blocked_at: new Date().toISOString() })
      .eq('youtube_id', youtubeId);

    await ctx.answerCallbackQuery({ text: '🚫 Blocked!' });

    // Update the message
    try {
      const originalText = ctx.callbackQuery.message?.caption || '';
      await ctx.editMessageCaption({
        caption: originalText + '\n\n🚫 *BLOCKED*',
        parse_mode: 'Markdown',
      });
    } catch (e) {
      // Message might not be editable
    }
  } catch (error) {
    console.error('Block callback error:', error);
    await ctx.answerCallbackQuery({ text: '❌ Error blocking' });
  }
}

module.exports = { registerCallbacks };
