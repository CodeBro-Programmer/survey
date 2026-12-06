/* Add your existing Supabase project URL and anon/public key below. Never put a service_role key in browser code. */
window.SUPABASE_CONFIG = {
  url: 'https://hmwrqcplezkqtrzxasno.supabase.co',
  anonKey: 'sb_publishable_V0ApPUwOtvz60jhWEA_lyA_fSX28F-n'
};

window.getSupabaseClient = function () {
  if (!window.supabase || !window.SUPABASE_CONFIG ||
      window.SUPABASE_CONFIG.url.startsWith('YOUR_') ||
      window.SUPABASE_CONFIG.anonKey.startsWith('YOUR_')) {
    throw new Error('Supabase is not configured. Add your project URL and anon key in js/config.js.');
  }
  if (!window._ncsSupabaseClient) {
    window._ncsSupabaseClient = window.supabase.createClient(
      window.SUPABASE_CONFIG.url,
      window.SUPABASE_CONFIG.anonKey
    );
  }
  return window._ncsSupabaseClient;
};
