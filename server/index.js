require('dotenv').config();
const express = require('express');
const cors = require('cors');

// Route imports
const feedRoutes = require('./routes/feed');
const searchRoutes = require('./routes/search');
const videoRoutes = require('./routes/video');
const settingsRoutes = require('./routes/settings');
const remoteRoutes = require('./routes/remote');
const { getWebhookHandler, startPolling, bot } = require('./bot');

// Cron jobs
const { scheduleDiscovery } = require('./jobs/discovery');
const { scheduleHealthcheck } = require('./jobs/healthcheck');
const { scheduleAnalytics } = require('./jobs/analytics');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get('/health', async (req, res) => {
  try {
    const supabase = require('./services/supabase');

    const { count: approved } = await supabase
      .from('videos')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'approved');

    const { count: pending } = await supabase
      .from('videos')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'pending');

    res.json({
      status: 'ok',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      videos_approved: approved || 0,
      videos_pending: pending || 0,
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
});

// Mount routes
app.use('/feed', feedRoutes);
app.use('/search', searchRoutes);
app.use('/video', videoRoutes);
app.use('/settings', settingsRoutes);
app.use('/remote', remoteRoutes);

// Telegram bot webhook endpoint (only if webhook URL is configured)
const webhookUrl = process.env.TELEGRAM_WEBHOOK_URL;
if (webhookUrl && webhookUrl !== 'placeholder') {
  app.post('/bot/webhook', getWebhookHandler());
}

// Export app for testing (supertest), start server only when run directly
module.exports = app;

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`KidVault server running on port ${PORT}`);

    // Start bot in polling mode for development, webhook for production
    if (!webhookUrl || webhookUrl === 'placeholder') {
      startPolling().catch(err => console.error('Bot polling error:', err));
    }

    // Schedule cron jobs
    scheduleDiscovery(bot);
    scheduleHealthcheck(bot);
    scheduleAnalytics(bot);
  });
}
