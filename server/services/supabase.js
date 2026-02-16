const { createClient } = require('@supabase/supabase-js');

// Service role key — full DB access, NOT the anon key
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
);

module.exports = supabase;
