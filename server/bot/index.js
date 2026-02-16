const { Bot, webhookCallback } = require('grammy');

// Only initialize bot if token is configured
const token = process.env.TELEGRAM_BOT_TOKEN;
let bot = null;

if (token && token !== 'placeholder') {
  bot = new Bot(token);

  // FIRST: Ignore messages from non-parent users (must be before commands)
  bot.use((ctx, next) => {
    const parentId = process.env.TELEGRAM_PARENT_ID;
    if (!parentId || parentId === 'placeholder') return next();
    if (String(ctx.from?.id) !== String(parentId)) return; // Silent ignore
    return next();
  });

  // Load command and callback handlers
  const { registerCommands } = require('./commands');
  const { registerCallbacks } = require('./callbacks');

  registerCommands(bot);
  registerCallbacks(bot);
}

// Express webhook handler
function getWebhookHandler() {
  if (!bot) return (req, res) => res.json({ ok: true, message: 'Bot not configured' });
  return webhookCallback(bot, 'express');
}

// Start bot in polling mode (for development)
async function startPolling() {
  if (!bot) {
    console.log('⚠️ Telegram bot not configured (missing TELEGRAM_BOT_TOKEN)');
    return;
  }
  console.log('🤖 Starting Telegram bot in polling mode...');
  await bot.start();
}

// Set webhook URL (for production)
async function setWebhook(url) {
  if (!bot) return;
  await bot.api.setWebhook(url);
  console.log(`🤖 Telegram webhook set to: ${url}`);
}

module.exports = { bot, getWebhookHandler, startPolling, setWebhook };
