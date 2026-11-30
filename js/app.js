/**
 * =========================================================
 * The Drafts Refined — Main Application Logic (Dynamic)
 * =========================================================
 */

/* ---------- Theme Toggle ---------- */
function initTheme() {
  const pref = localStorage.getItem("tdr_theme_pref") || localStorage.getItem("tdr_theme") || "light";
  let theme = pref;
  if (pref === "system") {
    theme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  document.documentElement.setAttribute("data-theme", theme);
  updateThemeIcon(theme);

  const btn = document.getElementById("themeToggle");
  if (btn) {
    btn.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme");
      const next = current === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      localStorage.setItem("tdr_theme", next);
      localStorage.setItem("tdr_theme_pref", next);
      updateThemeIcon(next);
    });
  }
}

function updateThemeIcon(theme) {
  const btn = document.getElementById("themeToggle");
  if (btn) btn.textContent = theme === "dark" ? "☀" : "☾";
}

/* ---------- Mobile Menu ---------- */
function initMobileMenu() {
  const btn = document.getElementById("mobileMenuBtn");
  const nav = document.getElementById("mainNav");
  if (btn && nav) {
    btn.addEventListener("click", () => nav.classList.toggle("open"));
  }
}

/* ---------- Auth UI (header button) ---------- */
function updateAuthUI() {
  const user = getCurrentUser();
  const link = document.getElementById("authLink");
  if (!link) return;

  const inPages = window.location.pathname.includes("/pages/");

  if (user) {
    if (user.role === "creator") {
      link.textContent = "Dashboard";
      link.href = inPages ? "../dashboard.html" : "dashboard.html";
    } else {
      link.textContent = "Profile";
      link.href = inPages ? "profile.html" : "pages/profile.html";
    }
  } else {
    link.textContent = "Login";
    link.href = inPages ? "login.html" : "pages/login.html";
  }
}

/* ---------- Media paths ---------- */
/** Fix relative image paths so they work from both / and /pages/ */
function resolveMediaUrl(url) {
  if (!url || typeof url !== "string") return "";
  const u = url.trim();
  if (!u) return "";
  if (/^(https?:|data:|blob:|\/\/)/i.test(u)) return u;
  const inPages = /\/pages\//.test(window.location.pathname);
  if (u.startsWith("/images/") || u.startsWith("images/")) {
    const file = u.replace(/^\/?images\//, "");
    // Encode path segments so spaces / special chars in filenames still load
    const safe = file.split("/").map(encodeURIComponent).join("/");
    return inPages ? `../images/${safe}` : `images/${safe}`;
  }
  if (u.startsWith("/")) return u;
  return inPages ? `../${u}` : u;
}

/** Rewrite src on <img> tags inside stored HTML for the current page depth */
function fixBodyImagePaths(html) {
  if (!html || typeof html !== "string") return html || "";
  return html.replace(
    /(<img\b[^>]*\bsrc\s*=\s*)(["'])([^"']+)\2/gi,
    (_, prefix, quote, src) => `${prefix}${quote}${resolveMediaUrl(src)}${quote}`
  );
}

/* ---------- Home Page Cards ---------- */
function createCardHTML(item) {
  const inPages = window.location.pathname.includes("/pages/");
  const postBase = inPages ? "post.html" : "pages/post.html";
  const href = `${postBase}?id=${encodeURIComponent(item.id)}`;
  const typeLabel = {
    poem: "Poem", story: "Essays & Stories", note: "Close Reading", thought: "Reflection"
  }[item.type] || item.type;
  const img = item.image_url ? resolveMediaUrl(item.image_url) : "";
  return `
    <a class="card content-card-link" href="${href}" target="_blank" rel="noopener" style="padding:1rem;">
      ${img ? `<img src="${escapeHtml(img)}" alt="" class="card-image" loading="lazy">` : ""}
      <span class="card-type">${typeLabel}</span>
      <h3>${escapeHtml(item.title)}</h3>
      <p class="card-excerpt">${escapeHtml(item.excerpt || "")}</p>
    </a>
  `;
}

async function renderHomeCards() {
  const raw = await getAllContent(); // published only
  // Reflections are notes-only — not featured on the home page
  const all = (raw || []).filter(p => p.type !== "thought");
  if (!all.length) {
    ["newUploadsGrid", "mostViewedGrid", "fanFavoritesGrid"].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = `<p style="color:var(--text-muted)">No posts yet. The creator can add content from the Dashboard.</p>`;
    });
    return;
  }

  // New Uploads
  const newest = [...all].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 3);
  const newGrid = document.getElementById("newUploadsGrid");
  if (newGrid) newGrid.innerHTML = newest.map(createCardHTML).join("");

  // Most Viewed
  const viewed = [...all].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 3);
  const viewGrid = document.getElementById("mostViewedGrid");
  if (viewGrid) viewGrid.innerHTML = viewed.map(createCardHTML).join("");

  // Fan Favorites
  const favs = [...all].sort((a, b) => (b.favorites || 0) - (a.favorites || 0)).slice(0, 3);
  const favGrid = document.getElementById("fanFavoritesGrid");
  if (favGrid) favGrid.innerHTML = favs.map(createCardHTML).join("");
}

/* ---------- Content lists on section pages ---------- */
async function renderContentList(type, containerId) {
  const items = await getContentByType(type);
  const container = document.getElementById(containerId);
  if (!container) return;

  if (!items.length) {
    container.innerHTML = `<p class="alert alert-info">No content yet. Check back soon, or the creator can publish from the Dashboard.</p>`;
    return;
  }

  const inPages = window.location.pathname.includes("/pages/");
  const postBase = inPages ? "post.html" : "pages/post.html";

  const typeLabels = { poem: "Poem", story: "Essays & Stories", note: "Close Reading", thought: "Reflection" };
  container.innerHTML = items.map(item => {
    const href = `${postBase}?id=${encodeURIComponent(item.id)}`;
    const label = typeLabels[item.type] || item.type;
    const img = item.image_url ? resolveMediaUrl(item.image_url) : "";
    return `
      <a class="content-card-link" href="${href}" target="_blank" rel="noopener">
        ${img ? `<img src="${escapeHtml(img)}" alt="" class="card-thumb" loading="lazy">` : ""}
        <span class="badge badge-${item.type}">${label}</span>
        <h2>${escapeHtml(item.title)}</h2>
        <div class="article-meta" style="margin:0.35rem 0 0.5rem;">
          <span>${formatDate(item.created_at)}</span>
          <span>${(item.views || 0).toLocaleString()} views</span>
          <span>${item.favorites || 0} favourites</span>
        </div>
        <p class="card-excerpt">${escapeHtml(item.excerpt || (item.body || "").replace(/<[^>]+>/g, " ").slice(0, 160))}${(item.excerpt || item.body || "").length > 160 ? "…" : ""}</p>
        <p style="margin-top:0.75rem;color:var(--accent);font-size:0.9rem;font-weight:500;">Read full piece →</p>
      </a>
    `;
  }).join("");
}


/* ---------- Reflections: Substack-Notes-style feed (creator-only posts) ---------- */
/** Turn stored body (plain text or Quill HTML) into plain text that keeps line breaks */
function bodyToPlainLines(htmlOrText) {
  if (!htmlOrText) return "";
  let s = String(htmlOrText);
  // Quill / HTML block boundaries → newlines before tags are stripped
  s = s.replace(/<\/(p|div|h[1-6]|li|tr|blockquote)>/gi, "\n");
  s = s.replace(/<br\s*\/?>/gi, "\n");
  s = s.replace(/<\/?(p|div|h[1-6]|li|ul|ol|tr|td|span|strong|em|b|i|u|a|blockquote)[^>]*>/gi, "");
  s = s.replace(/<[^>]+>/g, "");
  s = s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
  // Collapse runaway blank lines; keep single breaks for verse
  s = s.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  return s;
}

async function renderReflectionsFeed(containerId) {
  const items = await getContentByType("thought");
  const container = document.getElementById(containerId);
  if (!container) return;

  if (!items.length) {
    container.innerHTML = `<p class="notes-empty">No notes yet. When a reflection is ready, it will appear here.</p>`;
    return;
  }

  // Newest first
  const sorted = [...items].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  const canEdit = typeof isCreator === "function" && isCreator();
  const inPages = /\/pages\//.test(window.location.pathname);
  const editorBase = inPages ? "../editor.html" : "editor.html";

  container.innerHTML = sorted.map(item => {
    const body = (item.body || "").trim() || (item.excerpt || "").trim() || "";
    const plain = bodyToPlainLines(body);
    const actions = canEdit
      ? `<div class="note-actions">
           <button type="button" class="btn btn-outline note-edit-btn"
             onclick="window.location.href='${editorBase}?id=${encodeURIComponent(item.id)}'">Edit</button>
           <button type="button" class="btn btn-outline note-edit-btn"
             onclick="handleDeleteThought('${item.id}')">Delete</button>
         </div>`
      : "";
    return `
      <article class="note-card" data-id="${escapeHtml(String(item.id))}">
        <time class="note-date" datetime="${escapeHtml(item.created_at || "")}">${formatDateTime(item.created_at)}</time>
        <div class="note-body">${escapeHtml(plain).replace(/\n/g, "<br>")}</div>
        ${actions}
      </article>
    `;
  }).join("");
}

async function handleDeleteThought(id) {
  if (!id) return;
  if (typeof isCreator !== "function" || !isCreator()) {
    alert("Only the writer can delete reflections.");
    return;
  }
  if (!confirm("Delete this reflection?")) return;
  const result = await deletePost(id);
  if (result && result.success) {
    await renderReflectionsFeed("thoughtsList");
  } else {
    alert((result && result.message) || "Could not delete.");
  }
}

async function handlePublishNote(event) {
  event.preventDefault();
  const msg = document.getElementById("noteMsg");
  const ta = document.getElementById("noteBody");
  if (!ta) return;
  const body = (ta.value || "").trim();
  if (!body) {
    if (msg) { msg.textContent = "Write a short note first."; msg.className = "auth-message error"; }
    return;
  }
  if (typeof isCreator !== "function" || !isCreator()) {
    if (msg) { msg.textContent = "Only the writer can post reflections."; msg.className = "auth-message error"; }
    return;
  }
  // Title not used on the feed — store a neutral placeholder for the DB
  const result = await createPost({
    type: "thought",
    title: "Note",
    excerpt: body.slice(0, 120),
    body: body,
    status: "published"
  });
  if (msg) {
    msg.textContent = result.message || (result.success ? "Posted." : "Could not post.");
    msg.className = "auth-message " + (result.success ? "success" : "error");
  }
  if (result.success) {
    ta.value = "";
    await renderReflectionsFeed("thoughtsList");
  }
}

async function handleBookmark(id) {
  const result = await toggleBookmark(id);
  alert(result.message);
  // Refresh the list that contains this id
  const item = await getContentById(id);
  if (item) {
    const map = { poem: "poemsList", story: "storiesList", note: "notesList", thought: "thoughtsList" };
    renderContentList(item.type, map[item.type]);
  }
}

async function handleMarkRead(id) {
  const result = await markAsRead(id);
  if (!result || !result.success) {
    alert((result && result.message) || "Could not save. Please log in and try again.");
    return;
  }
  alert("Marked as read. Saved to your account (reading progress).");
  const btn = document.querySelector(`button[onclick*="handleMarkRead('${id}')"]`);
  if (btn) {
    btn.textContent = "✓ Read";
    btn.disabled = true;
  }
}

async function handleDownload(id) {
  const item = await getContentById(id);
  if (!item) {
    alert("This piece is not available offline yet. Open it once while online to keep a copy.");
    return;
  }
  // Keep a local copy so the piece remains readable offline
  if (typeof savePostForOffline === "function") {
    try { await savePostForOffline(item); } catch (_) {}
  }
  if (typeof downloadContent === "function") downloadContent(item);
}

/** Explicit “keep offline” for readers (used from post page) */
async function handleSaveOffline(id) {
  const item = await getContentById(id);
  if (!item) {
    alert("Could not save this piece for offline reading.");
    return;
  }
  if (typeof savePostForOffline === "function") {
    await savePostForOffline(item);
    alert("Saved for offline reading.");
  }
}


async function handleFavorite(id, btn) {
  const result = await toggleFavorite(id);
  if (!result.success) {
    alert(result.message || "Could not favourite");
    return;
  }
  if (btn) {
    if (result.favorited) {
      btn.classList.add("active");
      btn.textContent = "♥ Favourited";
    } else {
      btn.classList.remove("active");
      btn.textContent = "♥ Favourite";
    }
  }
  const el = document.querySelector(`.fav-count[data-id="${id}"]`);
  if (el) el.textContent = `${result.favorites} favourites`;
}

async function loadPostComments(postId) {
  const box = document.getElementById("comments-" + postId);
  if (!box) return;
  const comments = await getComments(postId);
  if (!comments.length) {
    box.innerHTML = `<p style="color:var(--text-muted);font-size:0.9rem;">No comments yet.</p>`;
    return;
  }
  box.innerHTML = comments.map(c => commentHTML(c)).join("");
}

async function handlePostCommentForPost(e, postId) {
  e.preventDefault();
  const input = document.getElementById("comment-input-" + postId);
  const textVal = (input?.value || "").trim();
  if (!textVal) return;
  const result = await addComment(textVal, postId);
  if (result.success) {
    input.value = "";
    await loadPostComments(postId);
  } else {
    alert(result.message || "Could not post comment");
  }
}

/* ---------- Contact page: comments with realtime ---------- */
async function renderComments() {
  const list = document.getElementById("commentList");
  if (!list) return;

  const comments = await getComments(null); // site-wide
  if (!comments.length) {
    list.innerHTML = `<p style="color:var(--text-muted)">No thoughts yet. Be the first to leave one.</p>`;
    return;
  }

  list.innerHTML = comments.map(c => commentHTML(c)).join("");
}

function commentHTML(c) {
  return `
    <div class="comment" data-id="${c.id}">
      <div class="comment-header">
        <span class="comment-author">${escapeHtml(c.name)}</span>
        <span class="comment-time">${formatDateTime(c.created_at)}</span>
      </div>
      <div class="comment-body">${escapeHtml(c.text)}</div>
    </div>
  `;
}

async function handlePostComment(e) {
  e.preventDefault();
  const textarea = document.getElementById("commentText");
  const msg = document.getElementById("commentMsg");
  if (!textarea) return;

  const result = await addComment(textarea.value, null);
  if (msg) {
    msg.textContent = result.message;
    msg.className = "auth-message " + (result.success ? "success" : "error");
  }
  if (result.success) {
    textarea.value = "";
    // Realtime subscription will also add it, but we can re-render for safety
    // (or just wait for the realtime event)
  }
}

/**
 * Start listening for new comments in real time
 */
function startCommentsRealtime() {
  const list = document.getElementById("commentList");
  if (!list) return;

  subscribeToComments((newComment) => {
    // Prepend the new comment without full re-render
    const emptyMsg = list.querySelector("p");
    if (emptyMsg) emptyMsg.remove();

    const div = document.createElement("div");
    div.innerHTML = commentHTML(newComment);
    list.insertBefore(div.firstElementChild, list.firstChild);
  }, null);
}

/* ---------- Contact form (Netlify Forms still works) ---------- */
async function handleContactForm(e) {
  e.preventDefault();
  const msg = document.getElementById("contactMsg");
  const name = document.getElementById("cName")?.value?.trim() || "";
  const email = document.getElementById("cEmail")?.value?.trim() || "";
  const subject = document.getElementById("cSubject")?.value?.trim() || "";
  const body = document.getElementById("cMessage")?.value?.trim() || "";

  if (!name || !email || !body) {
    if (msg) {
      msg.textContent = "Please fill in name, email, and message.";
      msg.className = "auth-message error";
    }
    return;
  }
  if (!sb) {
    if (msg) {
      msg.textContent = "Messaging is not configured yet.";
      msg.className = "auth-message error";
    }
    return;
  }

  if (msg) {
    msg.textContent = "Sending…";
    msg.className = "auth-message";
  }

  const { error } = await sb.from("contact_messages").insert({
    name,
    email,
    subject: subject || null,
    body
  });

  if (error) {
    if (msg) {
      msg.textContent = "Could not send: " + error.message;
      msg.className = "auth-message error";
    }
    return;
  }

  if (msg) {
    msg.textContent = "Thank you — your message was sent.";
    msg.className = "auth-message success";
  }
  e.target.reset();
}

async function fetchContactMessages() {
  if (!sb) return [];
  const { data, error } = await sb
    .from("contact_messages")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) {
    console.error(error);
    return [];
  }
  return data || [];
}

async function markMessageRead(id) {
  if (!sb) return;
  await sb.from("contact_messages").update({ is_read: true }).eq("id", id);
}

async function deleteContactMessage(id) {
  if (!sb) return { success: false };
  const { error } = await sb.from("contact_messages").delete().eq("id", id);
  return { success: !error, message: error?.message };
}

/* ---------- Login / Register ---------- */
function showAuthTab(tab) {
  document.getElementById("loginForm").classList.toggle("hidden", tab !== "login");
  document.getElementById("registerForm").classList.toggle("hidden", tab !== "register");
  document.querySelectorAll(".auth-tab").forEach(t => t.classList.remove("active"));
  document.getElementById(tab === "login" ? "tabLogin" : "tabRegister").classList.add("active");
  clearAuthMessage();
}

function clearAuthMessage() {
  const msg = document.getElementById("authMessage");
  if (msg) {
    msg.className = "auth-message";
    msg.textContent = "";
  }
}

async function handleLogin(e) {
  e.preventDefault();
  if (typeof isOnline === "function" && !isOnline()) {
    const msg = document.getElementById("authMessage");
    if (msg) {
      msg.textContent = "You are offline. Login is only available when connected.";
      msg.className = "auth-message error";
    }
    return;
  }
  const email = document.getElementById("loginEmail").value.trim();
  const password = document.getElementById("loginPassword").value;
  const result = await loginUser(email, password);
  const msg = document.getElementById("authMessage");

  if (msg) {
    msg.textContent = result.message;
    msg.className = "auth-message " + (result.success ? "success" : "error");
  }

  if (result.success) {
    setTimeout(() => {
      if (result.isAdmin) {
        window.location.href = "dashboard.html";
      } else {
        window.location.href = "../index.html";
      }
    }, 800);
  }
}

async function handleRegister(e) {
  e.preventDefault();
  if (typeof isOnline === "function" && !isOnline()) {
    const msg = document.getElementById("authMessage");
    if (msg) {
      msg.textContent = "You are offline. Registration is only available when connected.";
      msg.className = "auth-message error";
    }
    return;
  }
  const name = document.getElementById("regName").value.trim();
  const email = document.getElementById("regEmail").value.trim();
  const password = document.getElementById("regPassword").value;
  const result = await registerUser(name, email, password);
  const msg = document.getElementById("authMessage");

  if (msg) {
    msg.textContent = result.message;
    msg.className = "auth-message " + (result.success ? "success" : "error");
  }
}

async function handleLogout() {
  if (typeof isOnline === "function" && !isOnline()) {
    alert("You are offline. Logout is only available when connected.");
    return;
  }
  const result = await logoutUser();
  if (result && result.success === false) {
    alert(result.message || "Could not log out while offline.");
    return;
  }
  window.location.href = "../index.html";
}

/* ---------- Dashboard (Creator) ---------- */
function dashboardPaths() {
  // Root dashboard.html vs pages/dashboard.html
  const inPages = /\/pages\//.test(window.location.pathname);
  return {
    login: inPages ? "login.html" : "pages/login.html",
    home: inPages ? "../index.html" : "index.html",
    editor: inPages ? "../editor.html" : "editor.html"
  };
}

async function renderDashboard() {
  // Wait for session restore — publish redirect used to race this and "crash"
  if (typeof waitForAuth === "function") {
    await waitForAuth(5000);
  }

  const paths = dashboardPaths();
  const user = getCurrentUser();
  if (!user || user.role !== "creator") {
    window.location.href = paths.login;
    return;
  }

  // Sync any offline drafts now that we are online (dashboard only updates when connected)
  if (typeof isOnline === "function" && isOnline() && typeof syncOfflineDrafts === "function") {
    try {
      const syncResult = await syncOfflineDrafts();
      if (syncResult.synced > 0) {
        console.info(`[TDR] Dashboard synced ${syncResult.synced} offline draft(s).`);
      }
    } catch (_) {}
  }

  // Mode banner
  const banner = document.getElementById("modeBanner");
  if (banner) {
    banner.innerHTML = `
      <span>You are in <strong>Creator mode</strong>. All edits are live.</span>
      <a href="${paths.home}" class="btn btn-outline">View site as reader</a>
    `;
  }

  // Load posts — promote due schedules first
  let allForStats = await fetchAllPostsForCreator();
  await promoteDueScheduledPosts(allForStats);
  const fresh = await fetchAllPostsForCreator();
  const drafts = fresh.filter(p => p.status === "draft");
  const scheduled = fresh.filter(p => p.status === "scheduled");
  const published = fresh.filter(p => p.status === "published");

  const totalViews = published.reduce((s, i) => s + (i.views || 0), 0);
  const totalLikes = published.reduce((s, i) => s + (i.likes || 0), 0);
  const totalFavs = published.reduce((s, i) => s + (i.favorites || 0), 0);

  const statsEl = document.getElementById("statsGrid");
  if (statsEl) {
    statsEl.innerHTML = `
      <div class="stat-card"><div class="stat-value">${published.length}</div><div class="stat-label">Published</div></div>
      <div class="stat-card"><div class="stat-value">${totalViews.toLocaleString()}</div><div class="stat-label">Total Views</div></div>
      <div class="stat-card"><div class="stat-value">${scheduled.length}</div><div class="stat-label">Scheduled</div></div>
      <div class="stat-card"><div class="stat-value">${totalFavs.toLocaleString()}</div><div class="stat-label">Total Favorites</div></div>
    `;
  }

  const draftsBody = document.getElementById("draftsTableBody");
  if (draftsBody) {
    if (!drafts.length) {
      draftsBody.innerHTML = `<tr><td colspan="4" style="text-align:center;color:var(--text-muted)">No drafts. Click “+ New post” — work auto-saves here.</td></tr>`;
    } else {
      const ed = dashboardPaths().editor;
      draftsBody.innerHTML = drafts.map(item => `
        <tr>
          <td>${escapeHtml(item.title || "Untitled")}</td>
          <td><span class="badge badge-${item.type}">${item.type}</span></td>
          <td>${formatDate(item.updated_at || item.created_at)}</td>
          <td style="white-space:nowrap;">
            <button class="btn btn-outline" style="padding:0.25rem 0.6rem;font-size:0.85rem;"
              onclick="window.location.href='${ed}?id=${item.id}'">Continue</button>
            <button class="btn btn-outline" style="padding:0.25rem 0.6rem;font-size:0.85rem;"
              onclick="publishDraft('${item.id}')">Publish</button>
            <button class="btn btn-outline" style="padding:0.25rem 0.6rem;font-size:0.85rem;"
              onclick="handleDeletePost('${item.id}')">Delete</button>
          </td>
        </tr>
      `).join("");
    }
  }

  const schedBody = document.getElementById("scheduledTableBody");
  if (schedBody) {
    if (!scheduled.length) {
      schedBody.innerHTML = `<tr><td colspan="4" style="text-align:center;color:var(--text-muted)">No scheduled posts.</td></tr>`;
    } else {
      const edSched = dashboardPaths().editor;
      schedBody.innerHTML = scheduled.map(item => `
        <tr>
          <td>${escapeHtml(item.title || "Untitled")}</td>
          <td><span class="badge badge-${item.type}">${item.type}</span></td>
          <td>${item.scheduled_at ? formatDateTime(item.scheduled_at) : "—"}</td>
          <td style="white-space:nowrap;">
            <button class="btn btn-outline" style="padding:0.25rem 0.6rem;font-size:0.85rem;"
              onclick="window.location.href='${edSched}?id=${item.id}'">Edit</button>
            <button class="btn btn-outline" style="padding:0.25rem 0.6rem;font-size:0.85rem;"
              onclick="publishDraft('${item.id}')">Publish now</button>
            <button class="btn btn-outline" style="padding:0.25rem 0.6rem;font-size:0.85rem;"
              onclick="handleDeletePost('${item.id}')">Delete</button>
          </td>
        </tr>
      `).join("");
    }
  }

  const tbody = document.getElementById("postsTableBody");
  if (tbody) {
    if (!published.length) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:var(--text-muted)">No published posts yet.</td></tr>`;
    } else {
      const edPub = dashboardPaths().editor;
      tbody.innerHTML = published.map(item => `
        <tr>
          <td>${escapeHtml(item.title)}</td>
          <td><span class="badge badge-${item.type}">${item.type}</span></td>
          <td>${formatDate(item.created_at)}</td>
          <td>${item.views || 0}</td>
          <td>${item.favorites || 0}</td>
          <td style="white-space:nowrap;">
            <button class="btn btn-outline" style="padding:0.25rem 0.6rem;font-size:0.85rem;"
              onclick="window.location.href='${edPub}?id=${item.id}'">Edit</button>
            <button class="btn btn-outline" style="padding:0.25rem 0.6rem;font-size:0.85rem;"
              onclick="handleDeletePost('${item.id}')">Delete</button>
          </td>
        </tr>
      `).join("");
    }
  }
  // Contact inbox
  const inboxBody = document.getElementById("messagesTableBody");
  if (inboxBody) {
    const messages = await fetchContactMessages();
    if (!messages.length) {
      inboxBody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:var(--text-muted)">No messages yet.</td></tr>`;
    } else {
      inboxBody.innerHTML = messages.map(m => `
        <tr style="${m.is_read ? "" : "font-weight:600;"}">
          <td>${escapeHtml(m.name)}</td>
          <td><a href="mailto:${escapeHtml(m.email)}">${escapeHtml(m.email)}</a></td>
          <td>${escapeHtml(m.subject || "—")}</td>
          <td style="max-width:280px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${escapeHtml(m.body)}">${escapeHtml(m.body)}</td>
          <td style="white-space:nowrap;">
            <button class="btn btn-outline" style="padding:0.25rem 0.55rem;font-size:0.8rem;" onclick="viewContactMessage('${m.id}', this)" data-body="${escapeHtml(m.body).replace(/"/g, '&quot;')}">View</button>
            <button class="btn btn-outline" style="padding:0.25rem 0.55rem;font-size:0.8rem;" onclick="handleDeleteMessage('${m.id}')">Delete</button>
          </td>
        </tr>
      `).join("");
    }
  }

}


async function handleCreatePost(e) {
  e.preventDefault();
  const type = document.getElementById("newType").value;
  const title = document.getElementById("newTitle").value.trim();
  const excerpt = document.getElementById("newExcerpt").value.trim();
  const image_url = (document.getElementById("newImage") || {}).value?.trim() || "";
  const body = document.getElementById("newBody").value.trim();
  const msg = document.getElementById("createMsg");

  const result = await createPost({ type, title, excerpt, body, image_url });
  if (msg) {
    msg.textContent = result.success ? "Published successfully!" : result.message;
    msg.className = "auth-message " + (result.success ? "success" : "error");
  }
  if (result.success) {
    e.target.reset();
    renderDashboard();
  }
}

async function handleDeletePost(id) {
  if (!confirm("Delete this post permanently?")) return;
  const result = await deletePost(id);
  if (result.success) {
    renderDashboard();
  } else {
    alert(result.message);
  }
}

async function openEditModal(id) {
  window.location.href = "editor.html?id=" + encodeURIComponent(id);
}

function closeEditModal() {
  document.getElementById("editModal").classList.add("hidden");
}

async function handleUpdatePost(e) {
  e.preventDefault();
  const id = document.getElementById("editId").value;
  const type = document.getElementById("editType").value;
  const title = document.getElementById("editTitle").value.trim();
  const excerpt = document.getElementById("editExcerpt").value.trim();
  const image_url = (document.getElementById("editImage") || {}).value?.trim() || "";
  const body = document.getElementById("editBody").value.trim();

  const result = await updatePost(id, { type, title, excerpt, body, image_url });
  if (result.success) {
    closeEditModal();
    renderDashboard();
  } else {
    alert(result.message);
  }
}

/* ---------- Helpers ---------- */
function formatDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleDateString("en-IN", { year: "numeric", month: "short", day: "numeric" });
}

function formatDateTime(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleString("en-IN", {
    year: "numeric", month: "short", day: "numeric",
    hour: "2-digit", minute: "2-digit"
  });
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/* ---------- Boot ---------- */
document.addEventListener("DOMContentLoaded", async () => {
  initTheme();
  initMobileMenu();
  await initAuth();          // restores session & updates UI
  updateAuthUI();
});


async function publishDraft(id) {
  const result = await updatePost(id, { status: "published" });
  if (result.success) {
    renderDashboard();
  } else {
    alert(result.message || "Could not publish");
  }
}


async function viewContactMessage(id, btn) {
  const body = btn?.getAttribute("data-body") || "";
  alert(body);
  await markMessageRead(id);
  // lighten the row
  if (btn && btn.closest) {
    const row = btn.closest("tr");
    if (row) row.style.fontWeight = "normal";
  }
}

async function handleDeleteMessage(id) {
  if (!confirm("Delete this message?")) return;
  const result = await deleteContactMessage(id);
  if (result.success) renderDashboard();
  else alert(result.message || "Could not delete");
}
