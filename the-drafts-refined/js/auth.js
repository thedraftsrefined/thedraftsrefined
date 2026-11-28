/**
 * =========================================================
 * Authentication, Bookmarks, Reading Progress, Comments
 * Powered by Supabase (real-time ready)
 * =========================================================
 */

let currentUser = null;   // { id, email, name, role }
let currentSession = null;

/**
 * Initialise auth state on page load
 */
let authReadyResolve;
window.authReady = new Promise((resolve) => { authReadyResolve = resolve; });

async function initAuth() {
  if (!sb) {
    console.warn("Supabase not ready – running in offline/demo mode");
    if (authReadyResolve) authReadyResolve(null);
    return;
  }

  // Listen for auth changes
  sb.auth.onAuthStateChange(async (event, session) => {
    currentSession = session;
    if (session?.user) {
      await loadProfile(session.user);
    } else {
      currentUser = null;
    }
    updateAuthUI();
  });

  // Restore existing session
  const { data: { session } } = await sb.auth.getSession();
  if (session?.user) {
    currentSession = session;
    await loadProfile(session.user);
  }
  updateAuthUI();
  if (authReadyResolve) authReadyResolve(currentUser);
}

async function loadProfile(user) {
  const { data, error } = await sb
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (error || !data) {
    // Fallback if profile trigger hasn't fired yet
    currentUser = {
      id: user.id,
      email: user.email,
      name: user.user_metadata?.display_name || user.user_metadata?.name || user.email.split("@")[0],
      role: user.email === CREATOR_EMAIL ? "creator" : "viewer",
      avatar_url: null
    };
  } else {
    currentUser = {
      id: data.id,
      email: user.email,
      name: data.display_name || user.email.split("@")[0],
      role: data.is_creator ? "creator" : "viewer",
      avatar_url: data.avatar_url || null
    };
  }
}

function getCurrentUser() {
  return currentUser;
}

function isCreator() {
  return currentUser && currentUser.role === "creator";
}

/* ---------- Register ---------- */
async function registerUser(name, email, password) {
  // Offline lock: no registration without a connection
  if (typeof isOnline === "function" && !isOnline()) {
    return {
      success: false,
      message: "You are offline. Registration is only available when connected."
    };
  }
  if (!sb) return { success: false, message: "Backend not configured. Edit js/config.js first." };

  const { data, error } = await sb.auth.signUp({
    email,
    password,
    options: { data: { display_name: name, name } }
  });

  if (error) return { success: false, message: error.message };

  return {
    success: true,
    message: "Account created. You can now log in."
  };
}

/* ---------- Login ---------- */
async function loginUser(email, password) {
  // Offline lock: cannot log in while offline
  if (typeof isOnline === "function" && !isOnline()) {
    return {
      success: false,
      message: "You are offline. Login is only available when connected."
    };
  }
  if (!sb) return { success: false, message: "Backend not configured. Edit js/config.js first." };

  const { data, error } = await sb.auth.signInWithPassword({ email, password });

  if (error) return { success: false, message: error.message };

  await loadProfile(data.user);
  return {
    success: true,
    message: `Welcome back, ${currentUser?.name || "reader"}.`,
    isAdmin: isCreator()
  };
}

/* ---------- Logout ---------- */
async function logoutUser() {
  // Offline lock: cannot log out while offline (session stays until reconnect)
  if (typeof isOnline === "function" && !isOnline()) {
    return {
      success: false,
      message: "You are offline. Logout is only available when connected."
    };
  }
  if (sb) await sb.auth.signOut();
  currentUser = null;
  currentSession = null;
  return { success: true };
}

/* ---------- Bookmarks ---------- */
async function getBookmarks() {
  if (!currentUser || !sb) return [];
  const { data } = await sb
    .from("bookmarks")
    .select("post_id")
    .eq("user_id", currentUser.id);
  return (data || []).map(r => r.post_id);
}

async function toggleBookmark(postId) {
  if (!currentUser) return { success: false, message: "Please log in to bookmark." };
  if (!sb) return { success: false, message: "Backend not configured." };

  const existing = await getBookmarks();
  if (existing.includes(postId)) {
    await sb.from("bookmarks").delete()
      .eq("user_id", currentUser.id).eq("post_id", postId);
    return { success: true, bookmarked: false, message: "Removed from bookmarks." };
  } else {
    await sb.from("bookmarks").insert({
      user_id: currentUser.id,
      post_id: postId
    });
    return { success: true, bookmarked: true, message: "Added to bookmarks." };
  }
}

async function isBookmarked(postId) {
  const list = await getBookmarks();
  return list.includes(postId);
}

/* ---------- Reading Progress ---------- */
async function markAsRead(postId) {
  if (!currentUser || !sb) {
    return { success: false, message: "Please log in first." };
  }
  const { error } = await sb.from("reading_progress").upsert({
    user_id: currentUser.id,
    post_id: postId,
    progress: 100,
    completed: true,
    updated_at: new Date().toISOString()
  }, { onConflict: "user_id,post_id" });

  if (error) return { success: false, message: error.message };
  return { success: true, message: "Marked as read." };
}

async function isMarkedRead(postId) {
  if (!currentUser || !sb) return false;
  const { data } = await sb
    .from("reading_progress")
    .select("completed")
    .eq("user_id", currentUser.id)
    .eq("post_id", postId)
    .maybeSingle();
  return !!(data && data.completed);
}

async function waitForAuth(maxMs = 5000) {
  // Prefer the initAuth completion signal when available
  if (window.authReady) {
    try {
      await Promise.race([
        window.authReady,
        new Promise((r) => setTimeout(r, maxMs))
      ]);
    } catch (_) {}
  }
  if (currentUser) return currentUser;

  const start = Date.now();
  while (Date.now() - start < maxMs) {
    if (currentUser) return currentUser;
    if (sb) {
      const { data } = await sb.auth.getSession();
      if (data?.session?.user) {
        await loadProfile(data.session.user);
        if (currentUser) return currentUser;
      }
    }
    await new Promise(r => setTimeout(r, 120));
  }
  return getCurrentUser();
}

/* ---------- Comments (Realtime) ---------- */
async function getComments(postId = null) {
  if (!sb) return [];
  let query = sb
    .from("comments")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);

  if (postId) {
    query = query.eq("post_id", postId);
  } else {
    query = query.is("post_id", null); // site-wide thoughts
  }

  const { data } = await query;
  return (data || []).map(c => ({
    ...c,
    name: c.author_name || c.name || "Reader",
    text: c.body || c.text || ""
  }));
}

async function addComment(text, postId = null) {
  if (!currentUser) return { success: false, message: "Please log in to leave a comment." };
  if (!text.trim()) return { success: false, message: "Comment cannot be empty." };
  if (!sb) return { success: false, message: "Backend not configured." };

  const { error } = await sb.from("comments").insert({
    post_id: postId,
    user_id: currentUser.id,
    author_name: currentUser.name || "Reader",
    body: text.trim()
  });

  if (error) return { success: false, message: error.message };
  return { success: true, message: "Comment posted." };
}

/**
 * Subscribe to realtime comment inserts.
 * callback receives the new comment object.
 * Returns the channel so you can unsubscribe later if needed.
 */
function subscribeToComments(callback, postId = null) {
  if (!sb) return null;

  const filter = postId
    ? `post_id=eq.${postId}`
    : "post_id=is.null";

  const channel = sb
    .channel("comments-realtime-" + (postId || "global"))
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "comments",
        filter: filter
      },
      (payload) => {
        callback(payload.new);
      }
    )
    .subscribe();

  return channel;
}

/* ---------- Download as PDF (client-side via html2pdf) ---------- */
function downloadContent(item) {
  // Strip HTML for cleaner text fallback; keep structure in a print container
  const tmp = document.createElement("div");
  tmp.innerHTML = item.body || "";
  const plain = tmp.innerText || tmp.textContent || item.body || "";

  const container = document.createElement("div");
  container.style.cssText = "padding:28px;font-family:Georgia,serif;color:#1e2a3a;max-width:700px;";
  container.innerHTML = `
    <h1 style="font-size:22px;margin:0 0 8px;font-family:Georgia,serif;">${escapeHtml(item.title || "Untitled")}</h1>
    <p style="font-size:12px;color:#5a6a7e;margin:0 0 18px;">
      ${escapeHtml(item.type || "")} · ${escapeHtml(String(item.created_at || item.date || "").slice(0,10))}
    </p>
    <hr style="border:none;border-top:1px solid #c8d4e8;margin:0 0 18px;">
    <div style="font-size:13px;line-height:${item.type === "poem" ? "1.4" : "1.7"};white-space:pre-wrap;">${
      (item.body && item.body.includes("<")) ? item.body : escapeHtml(plain).replace(/\n/g, "<br>")
    }</div>
    <p style="margin-top:28px;font-size:11px;color:#8a9ab0;">The Drafts Refined</p>
  `;

  if (typeof html2pdf === "undefined") {
    // Fallback: open print dialog
    const w = window.open("", "_blank");
    w.document.write(`<html><head><title>${item.title}</title></head><body>${container.innerHTML}</body></html>`);
    w.document.close();
    w.print();
    return;
  }

  const filename = `${(item.title || "piece").replace(/[^a-z0-9]+/gi, "_")}.pdf`;
  html2pdf()
    .set({
      margin: 12,
      filename,
      image: { type: "jpeg", quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true },
      jsPDF: { unit: "mm", format: "a4", orientation: "portrait" }
    })
    .from(container)
    .save();
}

function escapeHtml(str) {
  if (str == null) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/* ---------- Favourite a post ---------- */
async function getFavoriteIds() {
  if (!currentUser || !sb) return [];
  const { data } = await sb
    .from("user_favorites")
    .select("post_id")
    .eq("user_id", currentUser.id);
  return (data || []).map(r => r.post_id);
}

async function isFavorited(postId) {
  const list = await getFavoriteIds();
  return list.includes(postId);
}

async function toggleFavorite(postId) {
  if (!sb || !currentUser) return { success: false, message: "Please log in." };
  const post = await fetchPostById(postId);
  if (!post) return { success: false, message: "Post not found." };

  const existing = await getFavoriteIds();
  const already = existing.includes(postId);
  let nextCount = post.favorites || 0;

  if (already) {
    await sb.from("user_favorites").delete()
      .eq("user_id", currentUser.id).eq("post_id", postId);
    nextCount = Math.max(0, nextCount - 1);
    await sb.from("posts").update({ favorites: nextCount }).eq("id", postId);
    return { success: true, favorites: nextCount, favorited: false, message: "Removed from favourites." };
  }

  const { error } = await sb.from("user_favorites").insert({
    user_id: currentUser.id,
    post_id: postId
  });
  if (error) return { success: false, message: error.message };
  nextCount = nextCount + 1;
  await sb.from("posts").update({ favorites: nextCount }).eq("id", postId);
  return { success: true, favorites: nextCount, favorited: true, message: "Added to favourites." };
}

async function getReadPostIds() {
  if (!currentUser || !sb) return [];
  const { data } = await sb
    .from("reading_progress")
    .select("post_id")
    .eq("user_id", currentUser.id)
    .eq("completed", true);
  return (data || []).map(r => r.post_id);
}

/** Load full post objects for a list of ids (published preferred) */
async function getPostsByIds(ids) {
  if (!sb || !ids || !ids.length) return [];
  const { data, error } = await sb
    .from("posts")
    .select("*")
    .in("id", ids);
  if (error) {
    console.error(error);
    return [];
  }
  // Keep order roughly by given ids
  const map = {};
  (data || []).forEach(p => { map[p.id] = p; });
  return ids.map(id => map[id]).filter(Boolean);
}



/* ---------- Profile update ---------- */
async function updateUserProfile({ display_name, avatar_url }) {
  if (!sb || !currentUser) return { success: false, message: "Not logged in." };
  const { error } = await sb
    .from("profiles")
    .update({
      display_name: display_name,
      avatar_url: avatar_url || null
    })
    .eq("id", currentUser.id);

  if (error) return { success: false, message: error.message };

  currentUser.name = display_name;
  currentUser.avatar_url = avatar_url || null;
  return { success: true, message: "Profile saved." };
}

async function updateUserPassword(newPassword) {
  if (!sb) return { success: false, message: "Backend not configured." };
  const { error } = await sb.auth.updateUser({ password: newPassword });
  if (error) return { success: false, message: error.message };
  return { success: true, message: "Password updated successfully." };
}
