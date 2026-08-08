/**
 * =========================================================
 * Supabase Client Initialisation
 * =========================================================
 * Loads the official Supabase JS library from CDN and creates
 * a single shared client under the name `sb` to avoid conflict
 * with the global `supabase` object provided by the CDN.
 */

let sb = null;   // our client instance

function initSupabase() {
  if (typeof window.supabase === "undefined") {
    console.error("Supabase JS library not loaded. Check the CDN script tag.");
    return null;
  }
  if (!SUPABASE_URL || SUPABASE_URL.includes("PASTE_") || SUPABASE_URL.includes("YOUR_PROJECT")) {
    console.warn("Supabase credentials not configured yet. Edit js/config.js");
    return null;
  }
  sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  return sb;
}

// Call immediately so other modules can use the client
initSupabase();
