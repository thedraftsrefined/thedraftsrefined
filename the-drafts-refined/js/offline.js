/**
 * =========================================================
 * The Drafts Refined — Offline Layer
 * =========================================================
 * - Detect online / offline
 * - Store downloaded posts for offline reading (IndexedDB)
 * - Queue creator drafts while offline; sync when back online
 * - Snapshot home cards so the home page can render offline
 * - Block auth actions (login / logout / register) while offline
 */

const TDR_DB_NAME = "tdr_offline";
const TDR_DB_VERSION = 1;
const STORE_POSTS = "saved_posts";
const STORE_DRAFTS = "offline_drafts";
const STORE_META = "meta";

let tdrDb = null;

function isOnline() {
  return typeof navigator !== "undefined" ? navigator.onLine : true;
}

function openOfflineDb() {
  if (tdrDb) return Promise.resolve(tdrDb);
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(TDR_DB_NAME, TDR_DB_VERSION);
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      tdrDb = req.result;
      resolve(tdrDb);
    };
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_POSTS)) {
        db.createObjectStore(STORE_POSTS, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORE_DRAFTS)) {
        const s = db.createObjectStore(STORE_DRAFTS, { keyPath: "localId", autoIncrement: true });
        s.createIndex("by_created", "created_at");
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: "key" });
      }
    };
  });
}

function idbReq(store, mode, fn) {
  return openOfflineDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(store, mode);
        const os = tx.objectStore(store);
        const result = fn(os);
        tx.oncomplete = () => resolve(result?.result !== undefined ? result.result : result);
        tx.onerror = () => reject(tx.error);
        if (result && result.onsuccess !== undefined) {
          result.onsuccess = () => resolve(result.result);
          result.onerror = () => reject(result.error);
        }
      })
  );
}

/* ---------- Saved posts (readers) ---------- */

async function savePostForOffline(post) {
  if (!post || !post.id) return false;
  const record = {
    ...post,
    _saved_at: new Date().toISOString()
  };
  await idbReq(STORE_POSTS, "readwrite", (os) => os.put(record));
  // Also ask SW to cache the post page URL if possible
  if (navigator.serviceWorker?.controller) {
    const path = window.location.pathname.includes("/pages/")
      ? `post.html?id=${encodeURIComponent(post.id)}`
      : `pages/post.html?id=${encodeURIComponent(post.id)}`;
    navigator.serviceWorker.controller.postMessage({
      type: "CACHE_URLS",
      urls: [new URL(path, window.location.href).href]
    });
  }
  return true;
}

async function getOfflinePost(id) {
  if (!id) return null;
  try {
    return await idbReq(STORE_POSTS, "readonly", (os) => os.get(id));
  } catch {
    return null;
  }
}

async function listOfflinePosts() {
  try {
    return await idbReq(STORE_POSTS, "readonly", (os) => os.getAll());
  } catch {
    return [];
  }
}

async function removeOfflinePost(id) {
  await idbReq(STORE_POSTS, "readwrite", (os) => os.delete(id));
}

/* ---------- Home snapshot (so home shows offline without updating) ---------- */

async function saveHomeSnapshot(posts) {
  await idbReq(STORE_META, "readwrite", (os) =>
    os.put({
      key: "home_snapshot",
      posts: posts || [],
      saved_at: new Date().toISOString()
    })
  );
}

async function getHomeSnapshot() {
  try {
    const row = await idbReq(STORE_META, "readonly", (os) => os.get("home_snapshot"));
    return row?.posts || [];
  } catch {
    return [];
  }
}

/* ---------- Creator offline drafts ---------- */

async function queueOfflineDraft(payload) {
  const record = {
    payload: { ...payload, status: "draft" },
    created_at: new Date().toISOString(),
    synced: false
  };
  const localId = await idbReq(STORE_DRAFTS, "readwrite", (os) => os.add(record));
  return localId;
}

async function listPendingDrafts() {
  try {
    const all = await idbReq(STORE_DRAFTS, "readonly", (os) => os.getAll());
    return (all || []).filter((d) => !d.synced);
  } catch {
    return [];
  }
}

async function markDraftSynced(localId) {
  const row = await idbReq(STORE_DRAFTS, "readonly", (os) => os.get(localId));
  if (!row) return;
  row.synced = true;
  row.synced_at = new Date().toISOString();
  await idbReq(STORE_DRAFTS, "readwrite", (os) => os.put(row));
}

async function deleteOfflineDraft(localId) {
  await idbReq(STORE_DRAFTS, "readwrite", (os) => os.delete(localId));
}

/**
 * Push queued drafts to Supabase when back online.
 * Called from the editor / dashboard / global online handler.
 */
async function syncOfflineDrafts() {
  if (!isOnline() || typeof createPost !== "function" || typeof isCreator !== "function") {
    return { synced: 0, failed: 0 };
  }
  if (!isCreator()) return { synced: 0, failed: 0 };

  const pending = await listPendingDrafts();
  let synced = 0;
  let failed = 0;

  for (const item of pending) {
    try {
      const result = await createPost(item.payload);
      if (result?.success) {
        await deleteOfflineDraft(item.localId);
        synced++;
      } else {
        failed++;
      }
    } catch {
      failed++;
    }
  }
  return { synced, failed };
}

/* ---------- Auth offline lock ---------- */

const OFFLINE_AUTH_MSG =
  "You are offline. Login, logout, and registration are only available when connected.";

function guardAuthOnline(actionName) {
  if (isOnline()) return { ok: true };
  return {
    ok: false,
    message: OFFLINE_AUTH_MSG
  };
}

/* ---------- UI: quiet offline indicator ---------- */

function ensureOfflineBanner() {
  if (document.getElementById("tdrOfflineBanner")) return;
  const el = document.createElement("div");
  el.id = "tdrOfflineBanner";
  el.setAttribute("role", "status");
  el.style.cssText = [
    "display:none",
    "position:fixed",
    "bottom:0",
    "left:0",
    "right:0",
    "z-index:9999",
    "padding:0.55rem 1rem",
    "text-align:center",
    "font-family:var(--font-sans, Inter, system-ui, sans-serif)",
    "font-size:0.85rem",
    "letter-spacing:0.02em",
    "background:#2c2a26",
    "color:#f7f4ef",
    "border-top:1px solid rgba(255,255,255,0.08)"
  ].join(";");
  el.textContent = "You are offline — reading saved pieces only. Home will not update until you reconnect.";
  document.body.appendChild(el);
}

function updateOfflineBanner() {
  ensureOfflineBanner();
  const el = document.getElementById("tdrOfflineBanner");
  if (!el) return;
  el.style.display = isOnline() ? "none" : "block";
}

function initOfflineListeners() {
  window.addEventListener("online", async () => {
    updateOfflineBanner();
    // Quiet sync of any creator drafts
    try {
      const result = await syncOfflineDrafts();
      if (result.synced > 0) {
        console.info(`[TDR] Synced ${result.synced} offline draft(s).`);
        // Soft notice for creator if on a writing page
        const msg = document.getElementById("editorMsg") || document.getElementById("authMessage");
        if (msg && typeof isCreator === "function" && isCreator()) {
          msg.textContent = `${result.synced} offline draft${result.synced === 1 ? "" : "s"} synced.`;
          msg.className = "auth-message status-msg success";
        }
      }
    } catch (e) {
      console.warn("Offline draft sync failed", e);
    }
  });
  window.addEventListener("offline", () => {
    updateOfflineBanner();
  });
  updateOfflineBanner();
}

/* ---------- Service worker registration ---------- */

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  const swUrl = window.location.pathname.includes("/pages/")
    ? "../sw.js"
    : "sw.js";
  window.addEventListener("load", () => {
    navigator.serviceWorker.register(swUrl).catch((err) => {
      console.warn("Service worker registration failed:", err);
    });
  });
}

/* ---------- Boot ---------- */

function initOffline() {
  registerServiceWorker();
  initOfflineListeners();
}

// Auto-init when script loads (safe on every page)
if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initOffline);
  } else {
    initOffline();
  }
}
