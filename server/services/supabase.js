const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

// Debug: log what we got (mask key for security)
console.log('[Supabase] URL:', supabaseUrl || 'MISSING');
console.log('[Supabase] Key:', supabaseKey ? supabaseKey.substring(0, 10) + '...' : 'MISSING');

if (!supabaseUrl || !supabaseKey) {
  console.error('[Supabase] Missing env vars. Available env keys:', Object.keys(process.env).filter(k => k.includes('SUPA') || k.includes('PORT')));
}

// Service role key — full DB access, NOT the anon key
const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseKey || 'placeholder'
);

module.exports = supabase;
