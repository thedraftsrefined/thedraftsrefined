/**
 * =========================================================
 * Posts / Content Layer (Supabase)
 * =========================================================
 * status: 'draft' | 'scheduled' | 'published'
 * Public pages show published + scheduled whose time has passed.
 */

function isLivePost(p) {
  if (!p) return false;
  if (p.status === "published") return true;
  if (p.status === "scheduled" && p.scheduled_at) {
    return new Date(p.scheduled_at).getTime() <= Date.now();
  }
  return false;
}

/** Fetch posts for public pages */
async function fetchPosts(type = null, { includeDrafts = false } = {}) {
  if (!sb) return [];

  let query = sb
    .from("posts")
    .select("*")
    .order("created_at", { ascending: false });

  if (!includeDrafts) {
    // published + scheduled (filter due ones client-side)
    query = query.in("status", ["published", "scheduled"]);
  }
  if (type) query = query.eq("type", type);

  const { data, error } = await query;
  if (error) {
    console.error("fetchPosts error:", error);
    return [];
  }
  let rows = data || [];
  if (!includeDrafts) {
    rows = rows.filter(isLivePost);
  }
  return rows;
}

/** All posts for dashboard */
async function fetchAllPostsForCreator() {
  if (!sb) return [];
  const { data, error } = await sb
    .from("posts")
    .select("*")
    .order("updated_at", { ascending: false });
  if (error) {
    console.error("fetchAllPostsForCreator:", error);
    return [];
  }
  return data || [];
}

async function fetchPostById(id) {
  if (!sb) return null;
  const { data, error } = await sb
    .from("posts")
    .select("*")
    .eq("id", id)
    .single();
  if (error) return null;
  return data;
}

async function createPost({ type, title, excerpt, body, image_url, status = "draft", scheduled_at = null }) {
  if (!isCreator()) return { success: false, message: "Only the creator can publish." };
  if (!sb) return { success: false, message: "Backend not configured." };

  const st = ["draft", "scheduled", "published"].includes(status) ? status : "draft";
  const { data, error } = await sb
    .from("posts")
    .insert({
      type: type || "poem",
      title: title || "Untitled",
      excerpt: excerpt || "",
      body: body || "",
      image_url: image_url || null,
      status: st,
      scheduled_at: st === "scheduled" ? scheduled_at : null,
      views: 0,
      likes: 0,
      favorites: 0,
      updated_at: new Date().toISOString()
    })
    .select()
    .single();

  if (error) return { success: false, message: error.message };
  const messages = {
    published: "Published.",
    scheduled: "Scheduled.",
    draft: "Saved to drafts."
  };
  return { success: true, post: data, message: messages[st] || "Saved." };
}

async function updatePost(id, { type, title, excerpt, body, image_url, status, scheduled_at }) {
  if (!isCreator()) return { success: false, message: "Only the creator can edit." };
  if (!sb) return { success: false, message: "Backend not configured." };

  const payload = {
    updated_at: new Date().toISOString()
  };
  if (type !== undefined) payload.type = type;
  if (title !== undefined) payload.title = title;
  if (excerpt !== undefined) payload.excerpt = excerpt || "";
  if (body !== undefined) payload.body = body;
  if (image_url !== undefined) payload.image_url = image_url || null;
  if (status !== undefined) payload.status = status;
  if (scheduled_at !== undefined) payload.scheduled_at = scheduled_at;
  if (status === "published") payload.scheduled_at = null;
  if (status === "draft") payload.scheduled_at = null;

  const { data, error } = await sb
    .from("posts")
    .update(payload)
    .eq("id", id)
    .select()
    .single();

  if (error) return { success: false, message: error.message };
  return { success: true, post: data, message: "Saved." };
}

async function deletePost(id) {
  if (!isCreator()) return { success: false, message: "Only the creator can delete." };
  if (!sb) return { success: false, message: "Backend not configured." };

  const { error } = await sb.from("posts").delete().eq("id", id);
  if (error) return { success: false, message: error.message };
  return { success: true };
}

async function incrementViews(id) {
  if (!sb) return;
  const post = await fetchPostById(id);
  if (post && isLivePost(post)) {
    await sb.from("posts").update({ views: (post.views || 0) + 1 }).eq("id", id);
  }
}

/** Promote due scheduled posts to published (call from dashboard) */
async function promoteDueScheduledPosts(posts) {
  if (!sb || !isCreator()) return;
  const due = (posts || []).filter(
    p => p.status === "scheduled" && p.scheduled_at && new Date(p.scheduled_at).getTime() <= Date.now()
  );
  for (const p of due) {
    await sb.from("posts").update({
      status: "published",
      scheduled_at: null,
      updated_at: new Date().toISOString()
    }).eq("id", p.id);
  }
  return due.length;
}

async function getAllContent() {
  // Online: live fetch + refresh home snapshot for offline use
  if (typeof isOnline === "function" && isOnline()) {
    const posts = await fetchPosts();
    if (typeof saveHomeSnapshot === "function" && posts?.length) {
      try { await saveHomeSnapshot(posts); } catch (_) {}
    }
    return posts;
  }
  // Offline: serve last home snapshot so the page shows but does not update
  if (typeof getHomeSnapshot === "function") {
    return getHomeSnapshot();
  }
  return [];
}

async function getContentByType(type) {
  if (typeof isOnline === "function" && isOnline()) {
    return fetchPosts(type);
  }
  // Offline: filter from saved posts + home snapshot
  const offline = typeof listOfflinePosts === "function" ? await listOfflinePosts() : [];
  const snap = typeof getHomeSnapshot === "function" ? await getHomeSnapshot() : [];
  const map = new Map();
  [...snap, ...offline].forEach((p) => { if (p?.id) map.set(p.id, p); });
  const all = Array.from(map.values());
  return type ? all.filter((p) => p.type === type) : all;
}

async function getContentById(id) {
  // Prefer live data when online
  if (typeof isOnline === "function" && isOnline()) {
    const live = await fetchPostById(id);
    if (live) {
      // Quietly keep a copy for offline reading when the post was opened
      if (typeof savePostForOffline === "function") {
        try { await savePostForOffline(live); } catch (_) {}
      }
      return live;
    }
  }
  // Offline (or not found live): use IndexedDB copy
  if (typeof getOfflinePost === "function") {
    const cached = await getOfflinePost(id);
    if (cached) return cached;
  }
  return null;
}
